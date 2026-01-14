/**
 * Monitoring Scheduler
 * Coordinates periodic health checks, resource monitoring, and report generation
 * using croner for cron job scheduling.
 */

import { Cron } from 'croner';
import type { Bot } from 'grammy';
import type { DockerService } from '../services/docker.js';
import type { WAHAService } from '../services/waha.js';
import type { Config } from '../types.js';

/**
 * Converts a numeric seconds value to an appropriate interval string
 * Automatically converts to minutes or hours when appropriate to stay within cron limits.
 *
 * @param seconds - Number of seconds
 * @returns Interval string in format: number + unit (s=seconds, m=minutes, h=hours)
 *
 * @example
 * ```typescript
 * normalizeInterval(30)    // Returns "30s"
 * normalizeInterval(60)    // Returns "1m"
 * normalizeInterval(300)   // Returns "5m"
 * normalizeInterval(3600)  // Returns "1h"
 * ```
 */
function normalizeInterval(seconds: number): string {
  // Convert to hours if >= 3600 seconds (1 hour)
  if (seconds >= 3600) {
    const hours = Math.floor(seconds / 3600);
    return `${hours}h`;
  }

  // Convert to minutes if >= 60 seconds (1 minute)
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m`;
  }

  // Use seconds for values under 60
  return `${seconds}s`;
}

/**
 * Converts an interval string (like "30s", "5m", "1h") to a cron expression
 *
 * @param interval - Interval string in format: number + unit (s=seconds, m=minutes, h=hours)
 * @returns Cron expression string compatible with croner
 *
 * @example
 * ```typescript
 * intervalToCron("30s")  // Returns cron for every 30 seconds
 * intervalToCron("5m")   // Returns cron for every 5 minutes
 * intervalToCron("1h")   // Returns cron for every hour
 * ```
 */
function intervalToCron(interval: string): string {
  const match = interval.match(/^(\d+)([smh])$/);
  if (!match) {
    throw new Error(`Invalid interval format: ${interval}. Expected format: <number><unit> (e.g., "30s", "5m", "1h")`);
  }

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case 's': // seconds
      if (value < 1 || value > 59) {
        throw new Error(`Seconds interval must be between 1 and 59, got ${value}`);
      }
      return `*/${value} * * * * *`;

    case 'm': // minutes
      if (value < 1 || value > 59) {
        throw new Error(`Minutes interval must be between 1 and 59, got ${value}`);
      }
      return `*/${value} * * * *`;

    case 'h': // hours
      if (value < 1 || value > 23) {
        throw new Error(`Hours interval must be between 1 and 23, got ${value}`);
      }
      return `0 */${value} * * *`;

    default:
      throw new Error(`Unknown interval unit: ${unit}. Expected 's', 'm', or 'h'`);
  }
}

/**
 * Performs container health check for all monitored containers
 * Checks if containers are running and reports any issues
 */
async function checkContainerHealth(
  bot: Bot,
  dockerService: DockerService,
  config: Config
): Promise<void> {
  try {
    if (!config.docker) {
      return; // No Docker config, skip check
    }

    const containers = await dockerService.listContainers();

    for (const container of containers) {
      const name = container.Names[0]?.replace(/^\//, '') || 'unknown';

      // Check if container is not running
      if (container.State !== 'running') {
        const message = `⚠️ Container Health Alert\n\nContainer: ${name}\nState: ${container.State}\nStatus: ${container.Status}`;

        // Send alert to all allowed users
        for (const userId of config.telegram.allowedUserIds) {
          try {
            await bot.api.sendMessage(userId, message);
          } catch (error) {
            console.error(`[SCHEDULER] Failed to send container health alert to user ${userId}:`, error);
          }
        }
      }
    }
  } catch (error) {
    console.error('[SCHEDULER] Container health check failed:', error);
  }
}

/**
 * Performs WhatsApp session health check
 * Verifies that the WhatsApp session is connected and working
 */
async function checkWhatsAppSession(
  bot: Bot,
  wahaService: WAHAService,
  config: Config
): Promise<void> {
  try {
    const isConnected = await wahaService.isConnected();

    if (!isConnected) {
      const message = `⚠️ WhatsApp Session Alert\n\nSession: ${config.waha.session}\nStatus: Disconnected\n\nPlease check the session status with /status`;

      // Send alert to all allowed users
      for (const userId of config.telegram.allowedUserIds) {
        try {
          await bot.api.sendMessage(userId, message);
        } catch (error) {
          console.error(`[SCHEDULER] Failed to send WhatsApp alert to user ${userId}:`, error);
        }
      }
    }
  } catch (error) {
    console.error('[SCHEDULER] WhatsApp session check failed:', error);
  }
}

/**
 * Performs system resource check for all monitored containers
 * Monitors CPU, memory usage and alerts if thresholds are exceeded
 */
async function checkSystemResources(
  bot: Bot,
  dockerService: DockerService,
  config: Config
): Promise<void> {
  try {
    if (!config.docker) {
      return; // No Docker config, skip check
    }

    const thresholds = config.thresholds || {};
    const cpuThreshold = thresholds.cpuPercent || 80;
    const memoryThreshold = thresholds.memoryPercent || 80;

    const containers = await dockerService.listContainers();

    for (const container of containers) {
      const name = container.Names[0]?.replace(/^\//, '') || 'unknown';

      // Only check running containers
      if (container.State !== 'running') {
        continue;
      }

      try {
        const stats = await dockerService.getContainerStats(name);
        const memoryPercent = stats.memoryLimit > 0
          ? (stats.memoryUsage / stats.memoryLimit) * 100
          : 0;

        const alerts: string[] = [];

        if (stats.cpuPercent > cpuThreshold) {
          alerts.push(`CPU: ${stats.cpuPercent.toFixed(2)}% (threshold: ${cpuThreshold}%)`);
        }

        if (memoryPercent > memoryThreshold) {
          alerts.push(`Memory: ${memoryPercent.toFixed(2)}% (threshold: ${memoryThreshold}%)`);
        }

        if (alerts.length > 0) {
          const message = `⚠️ Resource Usage Alert\n\nContainer: ${name}\n${alerts.join('\n')}`;

          // Send alert to all allowed users
          for (const userId of config.telegram.allowedUserIds) {
            try {
              await bot.api.sendMessage(userId, message);
            } catch (error) {
              console.error(`[SCHEDULER] Failed to send resource alert to user ${userId}:`, error);
            }
          }
        }
      } catch (error) {
        console.error(`[SCHEDULER] Failed to get stats for container ${name}:`, error);
      }
    }
  } catch (error) {
    console.error('[SCHEDULER] System resource check failed:', error);
  }
}

/**
 * Generates and sends a daily summary report
 * Includes status of all containers and WhatsApp session
 */
async function sendDailySummary(
  bot: Bot,
  dockerService: DockerService,
  wahaService: WAHAService,
  config: Config
): Promise<void> {
  try {
    const summaryParts: string[] = ['📊 Daily System Summary'];

    // Docker container status
    if (config.docker) {
      try {
        const containers = await dockerService.listContainers();
        summaryParts.push('\n🐳 Docker Containers:');

        for (const container of containers) {
          const name = container.Names[0]?.replace(/^\//, '') || 'unknown';
          const status = container.State === 'running' ? '✅' : '❌';
          summaryParts.push(`${status} ${name}: ${container.Status}`);
        }
      } catch (error) {
        summaryParts.push('\n🐳 Docker Containers: ❌ Failed to retrieve');
      }
    }

    // WhatsApp session status
    try {
      const session = await wahaService.getSessionStatus();
      const status = session.status === 'WORKING' ? '✅' : '❌';
      summaryParts.push(`\n💬 WhatsApp Session:`);
      summaryParts.push(`${status} ${session.name}: ${session.status}`);

      if (session.me) {
        summaryParts.push(`   Account: ${session.me.pushName} (${session.me.id})`);
      }
    } catch (error) {
      summaryParts.push('\n💬 WhatsApp Session: ❌ Failed to retrieve');
    }

    const message = summaryParts.join('\n');

    // Send summary to all allowed users
    for (const userId of config.telegram.allowedUserIds) {
      try {
        await bot.api.sendMessage(userId, message);
      } catch (error) {
        console.error(`[SCHEDULER] Failed to send daily summary to user ${userId}:`, error);
      }
    }
  } catch (error) {
    console.error('[SCHEDULER] Failed to generate daily summary:', error);
  }
}

/**
 * Starts all monitoring jobs based on configuration
 * Sets up periodic checks for container health, WhatsApp session, system resources,
 * and daily summary reports.
 *
 * @param bot - Grammy bot instance for sending alerts
 * @param dockerService - Docker service instance for container monitoring
 * @param wahaService - WAHA service instance for WhatsApp monitoring
 * @param config - Monitor configuration with intervals and thresholds
 * @returns Array of Cron job instances that can be stopped later
 *
 * @example
 * ```typescript
 * const bot = createBot(config);
 * const dockerService = new DockerService(config.docker);
 * const wahaService = new WAHAService(config.waha);
 *
 * const jobs = startMonitoring(bot, dockerService, wahaService, config);
 *
 * // Later, to stop monitoring:
 * stopMonitoring(jobs);
 * ```
 */
export function startMonitoring(
  bot: Bot,
  dockerService: DockerService,
  wahaService: WAHAService,
  config: Config
): Cron[] {
  const jobs: Cron[] = [];
  const monitoring = config.monitoring || {};

  console.log('[SCHEDULER] Starting monitoring jobs...');

  // Container health check (default: every 30 seconds)
  const containerInterval = monitoring.containerCheck || 30;
  const containerCron = intervalToCron(normalizeInterval(containerInterval));

  const containerJob = new Cron(containerCron, () => {
    checkContainerHealth(bot, dockerService, config).catch((error) => {
      console.error('[SCHEDULER] Container health check job error:', error);
    });
  });

  jobs.push(containerJob);
  console.log(`[SCHEDULER] Container health check scheduled: every ${containerInterval}s`);

  // WhatsApp session check (default: every 60 seconds)
  const whatsappInterval = monitoring.whatsappCheck || 60;
  const whatsappCron = intervalToCron(normalizeInterval(whatsappInterval));

  const whatsappJob = new Cron(whatsappCron, () => {
    checkWhatsAppSession(bot, wahaService, config).catch((error) => {
      console.error('[SCHEDULER] WhatsApp session check job error:', error);
    });
  });

  jobs.push(whatsappJob);
  console.log(`[SCHEDULER] WhatsApp session check scheduled: every ${whatsappInterval}s`);

  // System resources check (default: every 5 minutes)
  const resourceInterval = monitoring.resourceCheck || 300; // 300 seconds = 5 minutes
  const resourceCron = intervalToCron(normalizeInterval(resourceInterval));

  const resourceJob = new Cron(resourceCron, () => {
    checkSystemResources(bot, dockerService, config).catch((error) => {
      console.error('[SCHEDULER] System resource check job error:', error);
    });
  });

  jobs.push(resourceJob);
  console.log(`[SCHEDULER] System resource check scheduled: every ${Math.floor(resourceInterval / 60)}m`);

  // Daily summary (default: 9:00 AM)
  // Note: This can be configured by adding a dailySummary cron expression to config
  const dailySummaryTime = '0 9 * * *';

  const summaryJob = new Cron(dailySummaryTime, () => {
    sendDailySummary(bot, dockerService, wahaService, config).catch((error) => {
      console.error('[SCHEDULER] Daily summary job error:', error);
    });
  });

  jobs.push(summaryJob);
  console.log(`[SCHEDULER] Daily summary scheduled: ${dailySummaryTime}`);

  console.log(`[SCHEDULER] ${jobs.length} monitoring jobs started successfully`);

  return jobs;
}

/**
 * Stops all monitoring jobs
 * Useful for graceful shutdown of the monitoring service
 *
 * @param jobs - Array of Cron job instances returned from startMonitoring
 *
 * @example
 * ```typescript
 * const jobs = startMonitoring(bot, dockerService, wahaService, config);
 *
 * // On shutdown:
 * stopMonitoring(jobs);
 * ```
 */
export function stopMonitoring(jobs: Cron[]): void {
  console.log(`[SCHEDULER] Stopping ${jobs.length} monitoring jobs...`);

  for (const job of jobs) {
    try {
      job.stop();
    } catch (error) {
      console.error('[SCHEDULER] Error stopping job:', error);
    }
  }

  console.log('[SCHEDULER] All monitoring jobs stopped');
}
