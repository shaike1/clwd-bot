import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Bot } from 'grammy';
import { registerLogsCommand } from './logs.js';
import { DockerService } from '../services/docker.js';
import type { Config } from '../types.js';

describe('registerLogsCommand', () => {
  let bot: Bot;
  let dockerService: DockerService;
  let config: Config;
  let mockCtx: any;

  beforeEach(() => {
    // Mock bot
    bot = {
      command: vi.fn(),
    } as any;

    // Mock docker service
    dockerService = {
      getContainerLogs: vi.fn(),
    } as any;

    // Mock config
    config = {
      telegram: {
        botToken: 'test-token',
        allowedUserIds: [123456789],
      },
      docker: {
        socketPath: '/var/run/docker.sock',
        monitorContainers: ['clawdbot', 'waha'],
      },
      waha: {
        baseUrl: 'http://localhost:3000',
        apiKey: 'test-key',
        session: 'default',
      },
    };

    // Mock context
    mockCtx = {
      message: null,
      reply: vi.fn(),
      replyWithChatAction: vi.fn(),
      replyWithDocument: vi.fn(),
    };
  });

  it('should register logs command with bot', () => {
    registerLogsCommand(bot, dockerService, config);
    expect(bot.command).toHaveBeenCalledWith('logs', expect.any(Function));
  });

  it('should show usage when no container name provided', async () => {
    registerLogsCommand(bot, dockerService, config);
    const commandHandler = (bot.command as any).mock.calls[0][1];

    mockCtx.message = { text: '/logs' };
    await commandHandler(mockCtx);

    expect(mockCtx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Usage: /logs <container_name>'),
    );
  });

  it('should reject invalid container name', async () => {
    registerLogsCommand(bot, dockerService, config);
    const commandHandler = (bot.command as any).mock.calls[0][1];

    mockCtx.message = { text: '/logs invalid-container' };
    await commandHandler(mockCtx);

    expect(mockCtx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Invalid container name'),
    );
  });

  it('should fetch and display logs for valid container', async () => {
    registerLogsCommand(bot, dockerService, config);
    const commandHandler = (bot.command as any).mock.calls[0][1];

    const mockLogs = '[gateway] listening on ws://0.0.0.0:18789\n[waha] WAHA webhook received';
    (dockerService.getContainerLogs as any).mockResolvedValue(mockLogs);

    mockCtx.message = { text: '/logs clawdbot' };
    await commandHandler(mockCtx);

    expect(dockerService.getContainerLogs).toHaveBeenCalledWith('clawdbot', 50);
    expect(mockCtx.replyWithChatAction).toHaveBeenCalledWith('typing');
    expect(mockCtx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Logs for clawdbot'),
      { parse_mode: 'Markdown' },
    );
  });

  it('should send logs as file when exceeding message limit', async () => {
    registerLogsCommand(bot, dockerService, config);
    const commandHandler = (bot.command as any).mock.calls[0][1];

    // Create a very long log string (>4096 chars)
    const mockLogs = 'x'.repeat(5000);
    (dockerService.getContainerLogs as any).mockResolvedValue(mockLogs);

    mockCtx.message = { text: '/logs waha' };
    await commandHandler(mockCtx);

    expect(dockerService.getContainerLogs).toHaveBeenCalledWith('waha', 50);
    expect(mockCtx.replyWithDocument).toHaveBeenCalled();
  });

  it('should handle empty logs', async () => {
    registerLogsCommand(bot, dockerService, config);
    const commandHandler = (bot.command as any).mock.calls[0][1];

    (dockerService.getContainerLogs as any).mockResolvedValue('');

    mockCtx.message = { text: '/logs clawdbot' };
    await commandHandler(mockCtx);

    expect(mockCtx.reply).toHaveBeenCalledWith(
      expect.stringContaining('No logs available'),
    );
  });

  it('should handle errors gracefully', async () => {
    registerLogsCommand(bot, dockerService, config);
    const commandHandler = (bot.command as any).mock.calls[0][1];

    (dockerService.getContainerLogs as any).mockRejectedValue(
      new Error('Container not found: clawdbot'),
    );

    mockCtx.message = { text: '/logs clawdbot' };
    await commandHandler(mockCtx);

    expect(mockCtx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Error retrieving logs'),
    );
  });
});
