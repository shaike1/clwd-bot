/**
 * Basic bot example demonstrating how to set up clawdbot-monitor
 * with the /status command
 */

import { createBot } from '../src/bot.js';
import { DockerService } from '../src/services/docker.js';
import { WAHAService } from '../src/services/waha.js';
import { registerStatusCommand } from '../src/commands/status.js';
import type { MonitorConfig } from '../src/types.js';

// Example configuration
const config: MonitorConfig = {
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || 'YOUR_BOT_TOKEN',
    allowedUserIds: [123456789], // Replace with your Telegram user ID
  },
  docker: {
    socketPath: '/var/run/docker.sock',
    monitorContainers: ['clawdbot', 'waha'],
  },
  waha: {
    baseUrl: 'http://localhost:3000',
    apiKey: process.env.WAHA_API_KEY || 'YOUR_WAHA_API_KEY',
    session: 'default',
  },
};

async function main() {
  console.log('Starting clawdbot-monitor...');

  // Create services
  const dockerService = new DockerService(config.docker!);
  const wahaService = new WAHAService(config.waha);

  // Create and configure bot
  const bot = createBot(config);

  // Register commands
  registerStatusCommand(bot, dockerService, wahaService);

  // Add a simple /start command
  bot.command('start', async (ctx) => {
    await ctx.reply(
      'Welcome to Clawdbot Monitor!\n\n' +
      'Available commands:\n' +
      '/status - Show system status\n' +
      '/help - Show this message',
    );
  });

  bot.command('help', async (ctx) => {
    await ctx.reply(
      'Clawdbot Monitor Commands:\n\n' +
      '/status - Display current status of Docker containers and WhatsApp session\n' +
      '/start - Show welcome message\n' +
      '/help - Show this help message',
    );
  });

  // Start the bot
  console.log('Bot is starting...');
  await bot.start({
    onStart: (botInfo) => {
      console.log(`Bot @${botInfo.username} started successfully!`);
      console.log('Listening for commands...');
    },
  });

  // Handle graceful shutdown
  process.once('SIGINT', () => {
    console.log('\nReceived SIGINT, stopping bot...');
    bot.stop();
  });

  process.once('SIGTERM', () => {
    console.log('\nReceived SIGTERM, stopping bot...');
    bot.stop();
  });
}

// Run the bot
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
