import type { Bot } from 'grammy';
import { InlineKeyboard } from 'grammy';
import type { DockerService } from '../services/docker.js';
import type { Config } from '../types.js';

/**
 * Registers the /restart command with the Telegram bot.
 * Allows authorized users to restart monitored Docker containers with confirmation.
 *
 * Usage:
 *   /restart <container> - Restart a specific container (shows confirmation)
 *   /restart all - Restart all monitored containers (shows confirmation)
 *
 * Example:
 *   /restart clawdbot
 *   > Are you sure you want to restart clawdbot? [Yes] [No]
 *   > ✅ Successfully restarted clawdbot
 *
 * @param bot - Grammy Bot instance
 * @param dockerService - DockerService instance for container operations
 * @param config - Monitor configuration containing docker settings
 */
export function registerRestartCommand(
  bot: Bot,
  dockerService: DockerService,
  config: Config,
): void {
  // Register /restart command
  bot.command('restart', async (ctx) => {
    const args = ctx.message?.text?.split(' ').slice(1) || [];

    if (args.length === 0) {
      await ctx.reply(
        'Usage: /restart <container|all>\n\n' +
          `Available containers: ${config.docker?.monitorContainers.join(', ') || 'none'}`,
      );
      return;
    }

    const target = args[0].toLowerCase();

    // Validate container name
    const monitoredContainers = config.docker?.monitorContainers || [];

    if (target !== 'all' && !monitoredContainers.includes(target)) {
      await ctx.reply(
        `❌ Unknown container: ${target}\n\n` +
          `Available containers: ${monitoredContainers.join(', ')}`,
      );
      return;
    }

    // Create confirmation keyboard
    const keyboard = new InlineKeyboard()
      .text('Yes', `restart_confirm:${target}`)
      .text('No', `restart_cancel:${target}`);

    const containerList = target === 'all' ? monitoredContainers.join(', ') : target;

    await ctx.reply(
      `⚠️ Are you sure you want to restart ${target === 'all' ? 'all containers' : target}?\n\n` +
        `Containers: ${containerList}`,
      {
        reply_markup: keyboard,
      },
    );
  });

  // Handle confirmation callback
  bot.callbackQuery(/^restart_confirm:(.+)$/, async (ctx) => {
    const target = ctx.match[1];
    const monitoredContainers = config.docker?.monitorContainers || [];

    try {
      await ctx.answerCallbackQuery();
      await ctx.editMessageText(`🔄 Restarting ${target === 'all' ? 'all containers' : target}...`);

      if (target === 'all') {
        // Restart all monitored containers
        const results: { name: string; success: boolean; error?: string }[] = [];

        for (const containerName of monitoredContainers) {
          try {
            await dockerService.restartContainer(containerName);
            results.push({ name: containerName, success: true });
          } catch (error) {
            results.push({
              name: containerName,
              success: false,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        }

        // Build result message
        const successCount = results.filter((r) => r.success).length;
        const failCount = results.length - successCount;

        let message = `Restart completed: ${successCount} succeeded, ${failCount} failed\n\n`;

        for (const result of results) {
          if (result.success) {
            message += `✅ ${result.name}\n`;
          } else {
            message += `❌ ${result.name}: ${result.error}\n`;
          }
        }

        await ctx.editMessageText(message);
      } else {
        // Restart single container
        await dockerService.restartContainer(target);
        await ctx.editMessageText(`✅ Successfully restarted ${target}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      await ctx.editMessageText(`❌ Failed to restart ${target}: ${errorMessage}`);
    }
  });

  // Handle cancellation callback
  bot.callbackQuery(/^restart_cancel:(.+)$/, async (ctx) => {
    const target = ctx.match[1];
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(`❌ Restart cancelled for ${target === 'all' ? 'all containers' : target}`);
  });
}
