/**
 * Type definitions for clawdbot-monitor
 * Defines all interfaces and enums used throughout the monitoring service
 */

/**
 * Alert type enumeration
 * Represents the different categories of alerts that can be triggered
 */
export enum AlertType {
  ContainerRestart = 'container_restart',
  WhatsAppDisconnect = 'whatsapp_disconnect',
  HighCPU = 'high_cpu',
  HighMemory = 'high_memory',
  HighDisk = 'high_disk',
}

/**
 * Alert severity levels
 */
export enum AlertSeverity {
  Info = 'info',
  Warning = 'warning',
  Critical = 'critical',
}

/**
 * Docker configuration interface
 * Settings for Docker socket connection and container monitoring
 */
export interface DockerConfig {
  /** Path to Docker socket (usually /var/run/docker.sock) */
  socketPath: string;

  /** List of container names or IDs to monitor */
  monitorContainers: string[];
}

/**
 * Telegram bot configuration interface
 * Settings for Telegram notifications
 */
export interface TelegramConfig {
  /** Telegram bot token from BotFather */
  botToken: string;

  /** Array of Telegram user IDs allowed to interact with the bot */
  allowedUserIds: number[];

  /** Chat ID (deprecated, use allowedUserIds instead) */
  chatId?: string;
}

/**
 * WAHA (WhatsApp HTTP API) configuration interface
 * Settings for WhatsApp session monitoring
 */
export interface WAHAConfig {
  /** Base URL of the WAHA service */
  baseUrl: string;

  /** API key for WAHA authentication */
  apiKey: string;

  /** Session name to monitor */
  session: string;
}

/**
 * Monitoring intervals configuration
 * Defines how frequently different monitoring checks run
 */
export interface MonitoringIntervals {
  /** How often to check container status (in seconds) - or checkIntervalSeconds for legacy config */
  containerCheck?: number;
  checkIntervalSeconds?: number;

  /** How often to check WhatsApp session (in seconds) */
  whatsappCheck?: number;

  /** How often to check system resources (in seconds) */
  resourceCheck?: number;

  /** Enable container monitoring */
  enableContainerMonitoring?: boolean;

  /** Enable service health checks */
  enableServiceHealthCheck?: boolean;
}

/**
 * Monitoring thresholds configuration
 * Defines when alerts should be triggered based on resource usage
 */
export interface MonitoringThresholds {
  /** CPU usage threshold in percentage (0-100) */
  cpuPercent?: number;

  /** Memory usage threshold in percentage (0-100) */
  memoryPercent?: number;

  /** Disk usage threshold in percentage (0-100) */
  diskPercent?: number;

  /** Number of restart attempts before alerting */
  restartCountThreshold?: number;
}

/**
 * Alert configuration
 * Settings for alert delivery and filtering
 */
export interface AlertConfig {
  /** Enable/disable alerts globally */
  enabled?: boolean;

  /** Alert types to send (if not specified, all are sent) */
  types?: AlertType[];

  /** Minimum severity level to alert on */
  minSeverity?: AlertSeverity;

  /** Cooldown period in seconds before sending duplicate alerts */
  cooldownSeconds?: number;
}

/**
 * Main configuration interface
 * Matches the structure of config/monitor.json
 * Supports both simple and comprehensive monitoring configurations
 */
export interface MonitorConfig {
  /** Telegram bot configuration (required) */
  telegram: TelegramConfig;

  /** Docker configuration (optional) */
  docker?: DockerConfig;

  /** WAHA (WhatsApp) configuration (required) */
  waha: WAHAConfig;

  /** Monitoring check intervals (optional) */
  monitoring?: MonitoringIntervals;

  /** Resource usage thresholds (optional) */
  thresholds?: MonitoringThresholds;

  /** Alert configuration (optional) */
  alerts?: AlertConfig;
}

/**
 * Docker container status information
 * Represents the current state of a monitored container
 */
export interface ContainerStatus {
  /** Container name */
  name: string;

  /** Container ID (full SHA256 hash) */
  id: string;

  /** Container state (e.g., 'running', 'exited', 'paused') */
  state: string;

  /** Human-readable status (e.g., 'Up 2 hours', 'Exited (137)') */
  status: string;

  /** Health status if healthcheck is configured */
  health?: 'healthy' | 'unhealthy' | 'starting' | undefined;

  /** Number of times the container has been restarted */
  restartCount: number;

  /** Container creation timestamp (ISO 8601 string) */
  createdAt?: string;

  /** Timestamp when container last started (ISO 8601 string) */
  startedAt?: string;

  /** CPU usage in percentage (calculated) */
  cpuPercent?: number;

  /** Memory usage in bytes */
  memoryUsage?: number;

  /** Memory limit in bytes */
  memoryLimit?: number;
}

/**
 * WAHA WhatsApp session contact information
 * Information about the authenticated WhatsApp account
 */
export interface SessionContact {
  /** The contact ID (phone number in international format) */
  id: string;

  /** Display name or phone number associated with the account */
  pushName: string;
}

/**
 * WAHA WhatsApp session status information
 * Represents the connection status of a WhatsApp session
 */
export interface WhatsAppSession {
  /** Session name/identifier */
  name: string;

  /** Session connection status (e.g., 'CONNECTED', 'DISCONNECTED', 'LOADING') */
  status: string;

  /** Authenticated user information */
  me?: SessionContact;

  /** Last update timestamp (ISO 8601 string) */
  updatedAt?: string;
}

/**
 * Alert data structure
 * Represents a single alert event
 */
export interface Alert {
  /** Type of alert */
  type: AlertType;

  /** Human-readable alert message */
  message: string;

  /** Alert severity level */
  severity: AlertSeverity;

  /** Timestamp when alert was triggered (ISO 8601 string) */
  timestamp: string;

  /** Optional container or session name related to the alert */
  source?: string;

  /** Optional additional context data */
  details?: Record<string, unknown>;
}

/**
 * Alert history entry for tracking sent alerts
 * Used to prevent duplicate alerts within cooldown period
 */
export interface AlertHistory {
  /** Type of alert */
  type: AlertType;

  /** Source of the alert (container/session name) */
  source?: string;

  /** Timestamp when last sent (ISO 8601 string) */
  lastSent: string;

  /** Count of identical alerts in current period */
  count: number;
}

/**
 * Type alias for backward compatibility
 * Use MonitorConfig for new code
 */
export type Config = MonitorConfig;
