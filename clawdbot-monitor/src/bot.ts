import { Bot } from 'grammy';
import type { Config } from './types.js';
import { authMiddleware } from './middleware/auth.js';

/**
 * Creates and configures a Grammy Telegram bot instance.
 * Applies authentication middleware and sets up error handling.
 *
 * @param config - Monitor configuration containing telegram settings
 * @returns Configured Bot instance ready to be started
 *
 * @throws Error if botToken is invalid or missing
 *
 * @example
 * ```typescript
 * const config = loadConfig();
 * const bot = createBot(config);
 * await bot.start();
 * ```
 */
export function createBot(config: Config): Bot {
  const botToken = config.telegram.botToken;

  if (!botToken || typeof botToken !== 'string' || botToken.trim().length === 0) {
    throw new Error('Invalid or missing Telegram bot token in configuration');
  }

  // Create Grammy Bot instance with provided token
  const bot = new Bot(botToken);

  // Apply authentication middleware
  // This ensures only authorized users (in allowedUserIds) can interact with the bot
  bot.use(authMiddleware(config));

  // Set up error handler for Telegram API errors and unexpected failures
  bot.catch(async (err) => {
    const error = err.error;

    // Handle Telegram API errors
    if (error instanceof Error) {
      const errorMessage = error.message;

      // Telegram API errors
      if (errorMessage.includes('404')) {
        console.error('[BOT_ERROR] Telegram API Error 404: Chat not found or user blocked the bot');
      } else if (errorMessage.includes('403')) {
        console.error('[BOT_ERROR] Telegram API Error 403: Bot was blocked by user or lacking permissions');
      } else if (errorMessage.includes('400')) {
        console.error('[BOT_ERROR] Telegram API Error 400: Bad request - invalid parameters', {
          details: errorMessage,
        });
      } else if (errorMessage.includes('429')) {
        console.error('[BOT_ERROR] Telegram API Error 429: Too many requests - rate limited');
      } else if (errorMessage.includes('ECONNREFUSED')) {
        console.error('[BOT_ERROR] Network Error: Failed to connect to Telegram API (connection refused)');
      } else if (errorMessage.includes('ENOTFOUND')) {
        console.error('[BOT_ERROR] Network Error: Failed to resolve Telegram API hostname');
      } else if (errorMessage.includes('timeout') || errorMessage.includes('ETIMEDOUT')) {
        console.error('[BOT_ERROR] Network Error: Request to Telegram API timed out');
      } else {
        console.error('[BOT_ERROR] Telegram API Error:', errorMessage);
      }
    } else if (typeof error === 'string') {
      console.error('[BOT_ERROR] Unknown error:', error);
    } else {
      console.error('[BOT_ERROR] Unexpected error:', error);
    }

    // Log additional error context if available
    if (err.ctx) {
      const chatId = err.ctx.chat?.id || err.ctx.from?.id;
      console.error('[BOT_ERROR] Context:', {
        chatId,
        updateId: err.ctx.update?.update_id,
      });
    }
  });

  return bot;
}
