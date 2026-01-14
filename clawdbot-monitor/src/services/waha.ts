/**
 * WAHA (WhatsApp HTTP API) Service
 * Provides methods to interact with the WAHA API for monitoring WhatsApp sessions
 */

import fetch from 'node-fetch';
import type { WAHAConfig, WhatsAppSession } from '../types.js';

/**
 * Service class for interacting with WAHA API
 * Handles authentication, session status checks, and QR code retrieval
 */
export class WAHAService {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly session: string;

  /**
   * Create a new WAHA service instance
   * @param config - WAHA configuration containing baseUrl, apiKey, and session name
   */
  constructor(config: WAHAConfig) {
    // Ensure baseUrl doesn't have trailing slash for consistent URL construction
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.apiKey = config.apiKey;
    this.session = config.session;
  }

  /**
   * Get the current session status from WAHA
   * @returns Promise resolving to WhatsAppSession object containing connection status
   * @throws Error if the API request fails or session is not found
   */
  async getSessionStatus(): Promise<WhatsAppSession> {
    const url = `${this.baseUrl}/api/sessions/${this.session}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Api-Key': this.apiKey,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Session "${this.session}" not found in WAHA`);
        }
        throw new Error(
          `WAHA API error: ${response.status} ${response.statusText}`,
        );
      }

      const data = (await response.json()) as WhatsAppSession;
      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to get session status: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Get the QR code image for session authentication
   * @returns Promise resolving to Buffer containing QR code image data
   * @throws Error if the API request fails or QR code is not available
   */
  async getQRCode(): Promise<Buffer> {
    const url = `${this.baseUrl}/api/${this.session}/auth/qr`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Api-Key': this.apiKey,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(
            `QR code not available for session "${this.session}" (session may already be connected)`,
          );
        }
        throw new Error(
          `WAHA API error: ${response.status} ${response.statusText}`,
        );
      }

      const buffer = await response.buffer();
      return buffer;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to get QR code: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Check if the WhatsApp session is currently connected and working
   * @returns Promise resolving to true if session status is "WORKING", false otherwise
   */
  async isConnected(): Promise<boolean> {
    try {
      const session = await this.getSessionStatus();
      return session.status === 'WORKING';
    } catch (error) {
      // If we can't get the session status, consider it disconnected
      return false;
    }
  }
}
