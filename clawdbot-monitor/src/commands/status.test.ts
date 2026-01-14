import { describe, it, expect, vi } from 'vitest';
import { Bot } from 'grammy';
import { registerStatusCommand } from './status.js';
import type { DockerService } from '../services/docker.js';
import type { WAHAService } from '../services/waha.js';

describe('registerStatusCommand', () => {
  it('should register /status command handler', () => {
    const bot = new Bot('fake-token');
    const commandSpy = vi.spyOn(bot, 'command');

    const dockerService = {} as DockerService;
    const wahaService = {} as WAHAService;

    registerStatusCommand(bot, dockerService, wahaService);

    expect(commandSpy).toHaveBeenCalledWith('status', expect.any(Function));
  });

  it('should format status message with running containers', async () => {
    const bot = new Bot('fake-token');

    // Mock Docker service
    const mockContainers = [
      {
        Names: ['/clawdbot'],
        State: 'running',
        Status: 'Up 2 hours (healthy)',
        RestartCount: 0,
      },
      {
        Names: ['/waha'],
        State: 'exited',
        Status: 'Exited (137) 5 minutes ago',
        RestartCount: 2,
      },
    ];

    const dockerService = {
      listContainers: vi.fn().mockResolvedValue(mockContainers),
    } as unknown as DockerService;

    // Mock WAHA service
    const mockSession = {
      name: 'default',
      status: 'WORKING',
      me: {
        id: '972527497367',
        pushName: 'Test User',
      },
    };

    const wahaService = {
      getSessionStatus: vi.fn().mockResolvedValue(mockSession),
    } as unknown as WAHAService;

    // Mock context
    const ctx = {
      reply: vi.fn().mockResolvedValue(undefined),
    };

    registerStatusCommand(bot, dockerService, wahaService);

    // Get the registered handler
    const handler = (bot as any).handlers[0].middleware;
    await handler(ctx);

    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('📊 System Status'),
    );
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('✅ clawdbot - running (healthy) - 0 restarts'),
    );
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('❌ waha - exited - 2 restarts'),
    );
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('🟢 Connected (972527497367)'),
    );
  });

  it('should handle WAHA connection failure gracefully', async () => {
    const bot = new Bot('fake-token');

    const dockerService = {
      listContainers: vi.fn().mockResolvedValue([]),
    } as unknown as DockerService;

    const wahaService = {
      getSessionStatus: vi.fn().mockRejectedValue(new Error('Connection refused')),
    } as unknown as WAHAService;

    const ctx = {
      reply: vi.fn().mockResolvedValue(undefined),
    };

    registerStatusCommand(bot, dockerService, wahaService);

    const handler = (bot as any).handlers[0].middleware;
    await handler(ctx);

    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('🔴 Unable to connect to WAHA service'),
    );
  });

  it('should handle Docker API errors', async () => {
    const bot = new Bot('fake-token');

    const dockerService = {
      listContainers: vi.fn().mockRejectedValue(new Error('Docker daemon not running')),
    } as unknown as DockerService;

    const wahaService = {
      getSessionStatus: vi.fn().mockResolvedValue({ name: 'default', status: 'WORKING' }),
    } as unknown as WAHAService;

    const ctx = {
      reply: vi.fn().mockResolvedValue(undefined),
    };

    registerStatusCommand(bot, dockerService, wahaService);

    const handler = (bot as any).handlers[0].middleware;
    await handler(ctx);

    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('❌ Failed to get system status'),
    );
    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('Docker daemon not running'),
    );
  });

  it('should show different emojis for different WhatsApp states', async () => {
    const bot = new Bot('fake-token');

    const dockerService = {
      listContainers: vi.fn().mockResolvedValue([]),
    } as unknown as DockerService;

    // Test STARTING state
    const wahaService = {
      getSessionStatus: vi.fn().mockResolvedValue({
        name: 'default',
        status: 'STARTING',
      }),
    } as unknown as WAHAService;

    const ctx = {
      reply: vi.fn().mockResolvedValue(undefined),
    };

    registerStatusCommand(bot, dockerService, wahaService);

    const handler = (bot as any).handlers[0].middleware;
    await handler(ctx);

    expect(ctx.reply).toHaveBeenCalledWith(
      expect.stringContaining('⏳ Starting'),
    );
  });
});
