import type { Bot, Context } from 'grammy';
import { InputFile } from 'grammy';
import type { DockerService } from '../services/docker.js';
import type { Config } from '../types.js';

/**
 * Telegram message size limit (4096 characters)
 * If logs exceed this, they will be sent as a file attachment instead
 */
const TELEGRAM_MESSAGE_LIMIT = 4096;

/**
 * Default number of log lines to retrieve
 */
const DEFAULT_LOG_TAIL = 50;

/**
 * Registers the /logs command with the Grammy bot
 *
 * The command allows authorized users to retrieve container logs.
 * Usage: /logs <container_name>
 * Example: /logs clawdbot
 *
 * If the container name is omitted or invalid, shows usage instructions.
 * Logs are sent as formatted code blocks if under 4096 characters,
 * otherwise they are sent as a text file attachment.
 *
 * @param bot - Grammy Bot instance
 * @param dockerService - DockerService instance for retrieving container logs
 * @param config - Monitor configuration containing valid container names
 *
 * @example
 * ```typescript
 * const bot = createBot(config);
 * const dockerService = new DockerService(config.docker);
 * registerLogsCommand(bot, dockerService, config);
 * ```
 */
export function registerLogsCommand(
  bot: Bot,
  dockerService: DockerService,
  config: Config,
): void {
  bot.command('logs', async (ctx: Context) => {
    try {
      // Extract container name from command arguments
      const args = ctx.message?.text?.split(/\s+/).slice(1) || [];
      const containerName = args[0];

      // Validate container name
      if (!containerName) {
        await ctx.reply(
          'Usage: /logs <container_name>\n\n' +
          `Available containers: ${config.docker?.monitorContainers.join(', ') || 'none'}`,
        );
        return;
      }

      // Check if container is in monitored list
      const monitoredContainers = config.docker?.monitorContainers || [];
      if (!monitoredContainers.includes(containerName)) {
        await ctx.reply(
          `Invalid container name: ${containerName}\n\n` +
          `Available containers: ${monitoredContainers.join(', ')}`,
        );
        return;
      }

      // Show typing indicator while fetching logs
      await ctx.replyWithChatAction('typing');

      // Retrieve logs from Docker
      const logs = await dockerService.getContainerLogs(containerName, DEFAULT_LOG_TAIL);

      if (!logs || logs.trim().length === 0) {
        await ctx.reply(`No logs available for container: ${containerName}`);
        return;
      }

      // Prepare header for context
      const header = `Logs for ${containerName} (last ${DEFAULT_LOG_TAIL} lines):\n\n`;

      // Check if logs fit in a Telegram message
      const formattedLogs = `\`\`\`\n${logs.trim()}\n\`\`\``;
      const fullMessage = header + formattedLogs;

      if (fullMessage.length <= TELEGRAM_MESSAGE_LIMIT) {
        // Send as formatted message
        await ctx.reply(fullMessage, { parse_mode: 'Markdown' });
      } else {
        // Send as file if too large
        const fileName = `${containerName}-logs.txt`;
        const fileContent = logs.trim();

        // Create InputFile from buffer
        const file = new InputFile(Buffer.from(fileContent, 'utf-8'), fileName);

        await ctx.replyWithDocument(file, {
          caption: `Logs for ${containerName} (last ${DEFAULT_LOG_TAIL} lines)\nFile sent because logs exceed message limit.`,
        });
      }
    } catch (error) {
      console.error('[LOGS_COMMAND_ERROR]', error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Unknown error occurred while fetching logs';

      await ctx.reply(`Error retrieving logs: ${errorMessage}`);
    }
  });
}
