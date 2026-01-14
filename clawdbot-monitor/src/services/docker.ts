import Docker from 'dockerode';
import type { ContainerStatus, DockerConfig } from '../types.js';

/**
 * DockerService - Wrapper around dockerode for container monitoring
 *
 * Provides high-level methods for querying container status, stats,
 * logs, and performing restart operations.
 */
export class DockerService {
  private docker: Docker;
  private config: DockerConfig;

  /**
   * Initialize the Docker service
   *
   * @param config - Docker configuration with socket path and container list
   */
  constructor(config: DockerConfig) {
    this.config = config;
    this.docker = new Docker({ socketPath: config.socketPath });
  }

  /**
   * List all containers matching the monitored container names
   *
   * @returns Array of container objects from dockerode
   * @throws Error if Docker API is unreachable or returns an error
   */
  async listContainers(): Promise<Docker.ContainerInfo[]> {
    try {
      // Get all containers (including stopped ones)
      const allContainers = await this.docker.listContainers({ all: true });

      // Filter to only monitored containers
      const monitoredContainers = allContainers.filter((container) => {
        const containerNames = container.Names.map((name) => name.replace(/^\//, ''));
        return this.config.monitorContainers.some((monitorName) =>
          containerNames.includes(monitorName),
        );
      });

      return monitoredContainers;
    } catch (error) {
      throw new Error(`Failed to list containers: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get detailed information about a specific container
   *
   * @param name - Container name (without leading slash)
   * @returns Container inspect data
   * @throws Error if container not found or Docker API error
   */
  async inspectContainer(name: string): Promise<Docker.ContainerInspectInfo> {
    try {
      const container = this.docker.getContainer(name);
      const inspectData = await container.inspect();
      return inspectData;
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error && error.statusCode === 404) {
        throw new Error(`Container not found: ${name}`);
      }
      throw new Error(
        `Failed to inspect container ${name}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Get container status information in standardized format
   *
   * @param name - Container name
   * @returns ContainerStatus object with state, health, restart count, etc.
   * @throws Error if container not found or Docker API error
   */
  async getContainerStatus(name: string): Promise<ContainerStatus> {
    try {
      const inspectData = await this.inspectContainer(name);
      const state = inspectData.State;

      // Parse health status if available
      let health: 'healthy' | 'unhealthy' | 'starting' | undefined;
      if (state.Health) {
        const healthStatus = state.Health.Status;
        if (healthStatus === 'healthy' || healthStatus === 'unhealthy' || healthStatus === 'starting') {
          health = healthStatus;
        }
      }

      return {
        name: inspectData.Name.replace(/^\//, ''), // Remove leading slash
        id: inspectData.Id,
        state: state.Status,
        status: state.Status + (state.ExitCode ? ` (${state.ExitCode})` : ''),
        health,
        restartCount: inspectData.RestartCount || 0,
        createdAt: inspectData.Created,
        startedAt: state.StartedAt,
      };
    } catch (error) {
      throw new Error(
        `Failed to get container status for ${name}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Restart a specific container
   *
   * @param name - Container name
   * @throws Error if container not found, permission denied, or Docker API error
   */
  async restartContainer(name: string): Promise<void> {
    try {
      const container = this.docker.getContainer(name);
      await container.restart();
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error) {
        if (error.statusCode === 404) {
          throw new Error(`Container not found: ${name}`);
        }
        if (error.statusCode === 403) {
          throw new Error(`Permission denied: Cannot restart container ${name}`);
        }
      }
      throw new Error(
        `Failed to restart container ${name}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Get the last N lines of container logs
   *
   * @param name - Container name
   * @param tail - Number of lines to retrieve (default: 100)
   * @returns String containing the log output
   * @throws Error if container not found or Docker API error
   */
  async getContainerLogs(name: string, tail = 100): Promise<string> {
    try {
      const container = this.docker.getContainer(name);
      const logStream = await container.logs({
        stdout: true,
        stderr: true,
        tail,
        timestamps: false,
      });

      // Docker log streams include 8-byte headers; strip them
      return this.stripDockerLogHeaders(logStream);
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error && error.statusCode === 404) {
        throw new Error(`Container not found: ${name}`);
      }
      throw new Error(
        `Failed to get logs for container ${name}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Get real-time CPU and memory usage statistics for a container
   *
   * @param name - Container name
   * @returns Object with cpuPercent, memoryUsage (bytes), and memoryLimit (bytes)
   * @throws Error if container not found or Docker API error
   */
  async getContainerStats(name: string): Promise<{
    cpuPercent: number;
    memoryUsage: number;
    memoryLimit: number;
  }> {
    try {
      const container = this.docker.getContainer(name);

      // Get a single stats snapshot (stream: false)
      const stats = await container.stats({ stream: false });

      // Calculate CPU percentage
      const cpuDelta = stats.cpu_stats.cpu_usage.total_usage - stats.precpu_stats.cpu_usage.total_usage;
      const systemDelta =
        stats.cpu_stats.system_cpu_usage - (stats.precpu_stats.system_cpu_usage || 0);
      const cpuCount = stats.cpu_stats.online_cpus || 1;

      let cpuPercent = 0;
      if (systemDelta > 0 && cpuDelta > 0) {
        cpuPercent = (cpuDelta / systemDelta) * cpuCount * 100;
      }

      // Memory usage
      const memoryUsage = stats.memory_stats.usage || 0;
      const memoryLimit = stats.memory_stats.limit || 0;

      return {
        cpuPercent: Math.round(cpuPercent * 100) / 100, // Round to 2 decimals
        memoryUsage,
        memoryLimit,
      };
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error && error.statusCode === 404) {
        throw new Error(`Container not found: ${name}`);
      }
      throw new Error(
        `Failed to get stats for container ${name}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Strip Docker log stream headers (8 bytes per line)
   * Docker multiplexes stdout/stderr with a header format:
   * [stream_type, 0, 0, 0, size_byte1, size_byte2, size_byte3, size_byte4, ...data]
   *
   * @param buffer - Raw log buffer from Docker API
   * @returns Cleaned log string
   */
  private stripDockerLogHeaders(buffer: Buffer): string {
    const lines: string[] = [];
    let offset = 0;

    while (offset < buffer.length) {
      // Read 4-byte size (big-endian) starting at byte 4
      if (offset + 8 > buffer.length) break;

      const size = buffer.readUInt32BE(offset + 4);
      const start = offset + 8;
      const end = start + size;

      if (end > buffer.length) break;

      const line = buffer.slice(start, end).toString('utf-8');
      lines.push(line);

      offset = end;
    }

    return lines.join('');
  }
}
