import type { Bot } from 'grammy';
import { AlertSeverity, AlertType, type Alert, type MonitorConfig } from '../types.js';

/**
 * Manages alert sending and deduplication for the monitoring service
 *
 * Handles formatting, delivery, and cooldown tracking of alerts to prevent
 * duplicate notifications within a configurable time window.
 */
export class AlertManager {
  private bot: Bot;
  private config: MonitorConfig;
  private lastAlertTimes: Map<string, number>;

  /**
   * Creates an AlertManager instance
   *
   * @param bot - Grammy bot instance for sending messages
   * @param config - Monitor configuration with alert settings
   */
  constructor(bot: Bot, config: MonitorConfig) {
    this.bot = bot;
    this.config = config;
    this.lastAlertTimes = new Map();
  }

  /**
   * Sends an alert to all allowed users if it passes cooldown check
   *
   * @param alert - The alert to send
   * @returns Promise resolving to true if alert was sent, false if suppressed by cooldown
   */
  async sendAlert(alert: Alert): Promise<boolean> {
    // Check if alerts are enabled globally
    if (this.config.alerts?.enabled === false) {
      return false;
    }

    // Check if this alert type is enabled
    if (this.config.alerts?.types && !this.config.alerts.types.includes(alert.type)) {
      return false;
    }

    // Check minimum severity level
    if (this.config.alerts?.minSeverity) {
      const severityOrder = [AlertSeverity.Info, AlertSeverity.Warning, AlertSeverity.Critical];
      const alertSeverityIndex = severityOrder.indexOf(alert.severity);
      const minSeverityIndex = severityOrder.indexOf(this.config.alerts.minSeverity);

      if (alertSeverityIndex < minSeverityIndex) {
        return false;
      }
    }

    // Check cooldown to prevent duplicate alerts
    if (!this.shouldSendAlert(alert)) {
      return false;
    }

    // Format the alert message
    const message = this.formatAlert(alert);

    // Send to all allowed user IDs
    const userIds = this.config.telegram.allowedUserIds;
    const sendPromises = userIds.map((userId) =>
      this.bot.api.sendMessage(userId, message, { parse_mode: 'Markdown' })
    );

    try {
      await Promise.all(sendPromises);

      // Update last alert time after successful send
      const alertKey = this.getAlertKey(alert);
      this.lastAlertTimes.set(alertKey, Date.now());

      return true;
    } catch (error) {
      console.error('Failed to send alert:', error);
      return false;
    }
  }

  /**
   * Checks if an alert should be sent based on cooldown period
   *
   * @param alert - The alert to check
   * @returns true if enough time has passed since the last identical alert
   */
  shouldSendAlert(alert: Alert): boolean {
    const alertKey = this.getAlertKey(alert);
    const lastSentTime = this.lastAlertTimes.get(alertKey);

    // If never sent, allow it
    if (!lastSentTime) {
      return true;
    }

    // Get cooldown period (default to 5 minutes)
    const cooldownSeconds = this.config.alerts?.cooldownSeconds ?? 300;
    const cooldownMs = cooldownSeconds * 1000;

    const timeSinceLastAlert = Date.now() - lastSentTime;

    return timeSinceLastAlert >= cooldownMs;
  }

  /**
   * Formats an alert into a Markdown message with emoji and timestamp
   *
   * @param alert - The alert to format
   * @returns Formatted alert message
   */
  formatAlert(alert: Alert): string {
    // Select emoji based on severity
    const emoji = this.getEmojiForSeverity(alert.severity);

    // Format timestamp (convert ISO string to readable format)
    const date = new Date(alert.timestamp);
    const formattedTime = date.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    // Build message parts
    const parts: string[] = [
      `${emoji} *${alert.severity.toUpperCase()}*`,
      '',
      `*Type:* ${this.formatAlertType(alert.type)}`,
    ];

    if (alert.source) {
      parts.push(`*Source:* ${alert.source}`);
    }

    parts.push('', alert.message);

    if (alert.details && Object.keys(alert.details).length > 0) {
      parts.push('', '*Details:*');
      for (const [key, value] of Object.entries(alert.details)) {
        parts.push(`  • ${key}: ${value}`);
      }
    }

    parts.push('', `_${formattedTime}_`);

    return parts.join('\n');
  }

  /**
   * Gets the appropriate emoji for an alert severity level
   *
   * @param severity - The alert severity
   * @returns Emoji character
   */
  private getEmojiForSeverity(severity: AlertSeverity): string {
    switch (severity) {
      case AlertSeverity.Critical:
        return '🚨';
      case AlertSeverity.Warning:
        return '⚠️';
      case AlertSeverity.Info:
        return 'ℹ️';
      default:
        return 'ℹ️';
    }
  }

  /**
   * Formats an alert type into a human-readable string
   *
   * @param type - The alert type enum value
   * @returns Human-readable alert type
   */
  private formatAlertType(type: AlertType): string {
    switch (type) {
      case AlertType.ContainerRestart:
        return 'Container Restart';
      case AlertType.WhatsAppDisconnect:
        return 'WhatsApp Disconnect';
      case AlertType.HighCPU:
        return 'High CPU Usage';
      case AlertType.HighMemory:
        return 'High Memory Usage';
      case AlertType.HighDisk:
        return 'High Disk Usage';
    }
  }

  /**
   * Generates a unique key for an alert to track deduplication
   *
   * @param alert - The alert
   * @returns Unique key string
   */
  private getAlertKey(alert: Alert): string {
    const parts = [alert.type as string];
    if (alert.source) {
      parts.push(alert.source);
    }
    return parts.join(':');
  }
}
