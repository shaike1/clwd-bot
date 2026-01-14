/**
 * QR Code Command for Telegram Bot
 * Allows users to request the WhatsApp QR code for session authentication
 */

import { Bot, InputFile } from 'grammy';
import type { WAHAService } from '../services/waha.js';

/**
 * Registers the /qr command with the Grammy bot
 * Retrieves the QR code from WAHA service and sends it as a photo
 *
 * @param bot - Grammy bot instance to register the command with
 * @param wahaService - WAHAService instance for retrieving QR code
 *
 * @throws Error if bot registration fails or WAHA API errors occur
 *
 * @example
 * ```typescript
 * const bot = createBot(config);
 * const wahaService = new WAHAService(config.waha);
 * registerQRCommand(bot, wahaService);
 * ```
 */
export function registerQRCommand(bot: Bot, wahaService: WAHAService): void {
  bot.command('qr', async (ctx) => {
    try {
      // Check if session is already connected
      const isConnected = await wahaService.isConnected();
      if (isConnected) {
        await ctx.reply(
          'WhatsApp session is already connected. QR code is not available for connected sessions.',
        );
        return;
      }

      // Retrieve QR code from WAHA service
      const qrCodeBuffer = await wahaService.getQRCode();

      // Send QR code as photo with helpful caption
      await ctx.replyWithPhoto(new InputFile(qrCodeBuffer, 'qr-code.png'), {
        caption: 'Scan this QR code with WhatsApp to connect',
      });
    } catch (error) {
      if (error instanceof Error) {
        const errorMessage = error.message;

        // Handle specific error cases with helpful messages
        if (errorMessage.includes('already be connected')) {
          await ctx.reply(
            'WhatsApp session is already connected. QR code is not available.',
          );
        } else if (errorMessage.includes('Failed to get QR code')) {
          await ctx.reply(
            'Unable to retrieve QR code. Please ensure WAHA service is running and the session exists.',
          );
        } else if (errorMessage.includes('not available')) {
          await ctx.reply(
            'QR code is not currently available. The session may already be connected.',
          );
        } else {
          console.error('[QR_COMMAND] Error retrieving QR code:', errorMessage);
          await ctx.reply(
            'Failed to retrieve QR code. Please try again later.',
          );
        }
      } else {
        console.error('[QR_COMMAND] Unexpected error:', error);
        await ctx.reply(
          'An unexpected error occurred while retrieving the QR code.',
        );
      }
    }
  });
}
