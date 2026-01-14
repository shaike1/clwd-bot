import type { Bot } from 'grammy';
import type { DockerService } from '../services/docker.js';
import type { WAHAService } from '../services/waha.js';

/**
 * Register the /status command handler with the Telegram bot.
 * Displays current status of all monitored Docker containers and WhatsApp session.
 *
 * @param bot - Grammy bot instance
 * @param dockerService - Docker service for container monitoring
 * @param wahaService - WAHA service for WhatsApp session monitoring
 *
 * @example
 * ```typescript
 * const bot = createBot(config);
 * const dockerService = new DockerService(config.docker);
 * const wahaService = new WAHAService(config.waha);
 * registerStatusCommand(bot, dockerService, wahaService);
 * ```
 */
export function registerStatusCommand(
  bot: Bot,
  dockerService: DockerService,
  wahaService: WAHAService,
): void {
  bot.command('status', async (ctx) => {
    try {
      // Fetch container and WhatsApp statuses in parallel
      const [containers, whatsappSession] = await Promise.all([
        dockerService.listContainers(),
        wahaService.getSessionStatus().catch(() => null),
      ]);

      // Build status message
      let message = '📊 System Status\n\n';

      // Docker Containers section
      message += '🐳 Docker Containers:\n';

      if (containers.length === 0) {
        message += '  No monitored containers found\n';
      } else {
        for (const container of containers) {
          // Get detailed status for each container
          const containerName = container.Names[0]?.replace(/^\//, '') || 'unknown';
          const state = container.State;
          const restartCount = (container as any).RestartCount || 0;

          // Status emoji
          let statusEmoji = '❌';
          if (state === 'running') {
            // Check health status if available
            const health = container.Status.toLowerCase();
            if (health.includes('unhealthy')) {
              statusEmoji = '⚠️';
            } else if (health.includes('starting')) {
              statusEmoji = '⏳';
            } else {
              statusEmoji = '✅';
            }
          }

          // Format container line
          let statusLine = `${statusEmoji} ${containerName} - ${state}`;

          // Add health status if available
          if (state === 'running') {
            const health = container.Status.toLowerCase();
            if (health.includes('healthy')) {
              statusLine += ' (healthy)';
            } else if (health.includes('unhealthy')) {
              statusLine += ' (unhealthy)';
            } else if (health.includes('starting')) {
              statusLine += ' (starting)';
            }
          }

          // Add restart count
          statusLine += ` - ${restartCount} restart${restartCount !== 1 ? 's' : ''}`;

          message += `  ${statusLine}\n`;
        }
      }

      // WhatsApp section
      message += '\n📱 WhatsApp:\n';

      if (whatsappSession) {
        const status = whatsappSession.status;
        let statusEmoji = '🔴';
        let statusText = status;

        if (status === 'WORKING') {
          statusEmoji = '🟢';
          statusText = 'Connected';
        } else if (status === 'STARTING' || status === 'SCAN_QR_CODE') {
          statusEmoji = '⏳';
          statusText = status === 'SCAN_QR_CODE' ? 'Waiting for QR scan' : 'Starting';
        } else if (status === 'FAILED') {
          statusEmoji = '❌';
          statusText = 'Failed';
        }

        message += `  ${statusEmoji} ${statusText}`;

        // Add phone number if connected
        if (whatsappSession.me?.id) {
          message += ` (${whatsappSession.me.id})`;
        }

        message += '\n';
      } else {
        message += '  🔴 Unable to connect to WAHA service\n';
      }

      await ctx.reply(message);
    } catch (error) {
      console.error('[STATUS_COMMAND_ERROR]', error);

      let errorMessage = '❌ Failed to get system status\n\n';

      if (error instanceof Error) {
        errorMessage += `Error: ${error.message}`;
      } else {
        errorMessage += 'An unknown error occurred';
      }

      await ctx.reply(errorMessage);
    }
  });
}
