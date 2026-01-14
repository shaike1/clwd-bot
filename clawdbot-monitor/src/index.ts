/**
 * Clawdbot Monitor - Main Entry Point
 * Telegram bot for monitoring Docker containers and WhatsApp sessions
 */

import { loadConfig } from './config.js';
import { createBot } from './bot.js';
import { DockerService } from './services/docker.js';
import { WAHAService } from './services/waha.js';
import { registerStatusCommand } from './commands/status.js';
import { registerRestartCommand } from './commands/restart.js';
import { registerLogsCommand } from './commands/logs.js';
import { registerQRCommand } from './commands/qr.js';
import { startMonitoring, stopMonitoring } from './monitoring/scheduler.js';
import type { Cron } from 'croner';

/**
 * Global state for monitoring jobs and bot instance
 * Used for graceful shutdown handling
 */
let monitoringJobs: Cron[] = [];
let botInstance: ReturnType<typeof createBot> | null = null;

/**
 * Main application entry point
 * Loads configuration, initializes services, starts the bot, and sets up monitoring
 */
async function main(): Promise<void> {
  console.log('[MONITOR] Starting Clawdbot Monitor...');

  try {
    // Load configuration from config/monitor.json
    console.log('[MONITOR] Loading configuration...');
    const config = loadConfig();
    console.log('[MONITOR] Configuration loaded successfully');

    // Validate required config
    if (!config.docker) {
      throw new Error('Docker configuration is required');
    }

    // Initialize services
    console.log('[MONITOR] Initializing services...');
    const dockerService = new DockerService(config.docker);
    const wahaService = new WAHAService(config.waha);
    console.log('[MONITOR] Services initialized');

    // Create and configure Telegram bot
    console.log('[MONITOR] Creating Telegram bot...');
    const bot = createBot(config);
    botInstance = bot;
    console.log('[MONITOR] Bot created successfully');

    // Register all commands
    console.log('[MONITOR] Registering commands...');
    registerStatusCommand(bot, dockerService, wahaService);
    registerRestartCommand(bot, dockerService, config);
    registerLogsCommand(bot, dockerService, config);
    registerQRCommand(bot, wahaService);
    console.log('[MONITOR] Commands registered: /status, /restart, /logs, /qr');

    // Add basic help commands
    bot.command('start', async (ctx) => {
      await ctx.reply(
        'Welcome to Clawdbot Monitor!\n\n' +
          'Available commands:\n' +
          '/status - Show system status\n' +
          '/restart - Restart a container\n' +
          '/logs - View container logs\n' +
          '/qr - Get WhatsApp QR code\n' +
          '/help - Show this message',
      );
    });

    bot.command('help', async (ctx) => {
      await ctx.reply(
        'Clawdbot Monitor Commands:\n\n' +
          '/status - Display current status of Docker containers and WhatsApp session\n' +
          '/restart <container|all> - Restart a Docker container\n' +
          '/logs <container> - View logs from a Docker container\n' +
          '/qr - Get WhatsApp QR code for authentication\n' +
          '/start - Show welcome message\n' +
          '/help - Show this help message',
      );
    });

    // Start monitoring scheduler
    console.log('[MONITOR] Starting monitoring scheduler...');
    monitoringJobs = startMonitoring(bot, dockerService, wahaService, config);
    console.log('[MONITOR] Monitoring scheduler started');

    // Start the bot
    console.log('[MONITOR] Starting bot...');
    await bot.start({
      onStart: (botInfo) => {
        console.log(`[MONITOR] Bot @${botInfo.username} started successfully`);
        console.log('[MONITOR] Listening for commands...');
      },
    });

    // Send startup notification to all allowed users
    const startupMessage = '🤖 Clawdbot Monitor started successfully\n\nUse /status to check system status';
    for (const userId of config.telegram.allowedUserIds) {
      try {
        await bot.api.sendMessage(userId, startupMessage);
      } catch (error) {
        console.error(`[MONITOR] Failed to send startup notification to user ${userId}:`, error);
      }
    }

    console.log('[MONITOR] Clawdbot Monitor is now running');
  } catch (error) {
    console.error('[MONITOR] Fatal error during startup:', error);

    if (error instanceof Error) {
      console.error('[MONITOR] Error details:', error.message);
      console.error('[MONITOR] Stack trace:', error.stack);
    }

    // Attempt cleanup before exiting
    await shutdown();
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 * Stops monitoring jobs and the Telegram bot, then exits the process
 */
async function shutdown(): Promise<void> {
  console.log('[MONITOR] Shutting down gracefully...');

  // Stop monitoring jobs
  if (monitoringJobs.length > 0) {
    console.log('[MONITOR] Stopping monitoring jobs...');
    stopMonitoring(monitoringJobs);
    monitoringJobs = [];
    console.log('[MONITOR] Monitoring jobs stopped');
  }

  // Stop the bot
  if (botInstance) {
    console.log('[MONITOR] Stopping bot...');
    try {
      await botInstance.stop();
      console.log('[MONITOR] Bot stopped');
    } catch (error) {
      console.error('[MONITOR] Error stopping bot:', error);
    }
    botInstance = null;
  }

  console.log('[MONITOR] Shutdown complete');
}

/**
 * Register signal handlers for graceful shutdown
 */
process.on('SIGINT', async () => {
  console.log('[MONITOR] Received SIGINT signal');
  await shutdown();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('[MONITOR] Received SIGTERM signal');
  await shutdown();
  process.exit(0);
});

/**
 * Handle uncaught exceptions
 */
process.on('uncaughtException', async (error) => {
  console.error('[MONITOR] Uncaught exception:', error);
  await shutdown();
  process.exit(1);
});

/**
 * Handle unhandled promise rejections
 */
process.on('unhandledRejection', async (reason, promise) => {
  console.error('[MONITOR] Unhandled promise rejection at:', promise, 'reason:', reason);
  await shutdown();
  process.exit(1);
});

// Start the application
main().catch(async (error) => {
  console.error('[MONITOR] Unhandled error in main:', error);
  await shutdown();
  process.exit(1);
});
