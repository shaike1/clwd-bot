import type { Middleware } from 'grammy';
import type { Context } from 'grammy';
import type { Config } from '../types.js';

/**
 * Creates a Grammy middleware that authenticates Telegram users based on configured allowed IDs.
 * Authorized users proceed to the next handler; unauthorized users are silently ignored
 * (no response sent, which is a security best practice to avoid revealing bot existence to attackers).
 *
 * @param config - The monitor configuration containing telegram.allowedUserIds
 * @returns A Grammy Middleware function
 *
 * @example
 * ```typescript
 * const config = loadConfig();
 * bot.use(authMiddleware(config));
 * ```
 */
export function authMiddleware(config: Config): Middleware<Context> {
  return async (ctx, next) => {
    // Extract user ID from context
    const userId = ctx.from?.id;

    // If no user ID, silently ignore
    if (!userId) {
      return;
    }

    // Check if user is in the allowed list
    const isAuthorized = config.telegram.allowedUserIds.includes(userId);

    if (isAuthorized) {
      // Call next middleware/handler
      await next();
    } else {
      // Log the unauthorized attempt
      const username = ctx.from?.username || 'unknown';
      console.warn(
        `[AUTH] Unauthorized access attempt from user ID ${userId} (username: @${username})`
      );
      // Silently ignore - no response sent to unauthorized users
    }
  };
}
