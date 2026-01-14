# Commands

This directory contains Telegram bot command handlers for clawdbot-monitor.

## Available Commands

### `/status`

Displays the current status of all monitored Docker containers and WhatsApp sessions.

**Usage:**
```
/status
```

**Output:**
```
📊 System Status

🐳 Docker Containers:
  ✅ clawdbot - running (healthy) - 0 restarts
  ❌ waha - stopped - 2 restarts

📱 WhatsApp:
  🟢 Connected (972527497367)
```

**Status Indicators:**

Docker Containers:
- ✅ Running and healthy
- ⚠️ Running but unhealthy
- ⏳ Starting/health check in progress
- ❌ Stopped or exited

WhatsApp:
- 🟢 Connected (WORKING)
- ⏳ Starting/Waiting for QR scan
- 🔴 Disconnected/Failed
- 🔴 Unable to connect to WAHA service

## Implementation

To register commands in your bot:

```typescript
import { createBot } from './bot.js';
import { DockerService } from './services/docker.js';
import { WAHAService } from './services/waha.js';
import { registerStatusCommand } from './commands/status.js';
import { loadConfig } from './config.js';

// Load configuration
const config = loadConfig();

// Create services
const dockerService = new DockerService(config.docker);
const wahaService = new WAHAService(config.waha);

// Create and configure bot
const bot = createBot(config);

// Register commands
registerStatusCommand(bot, dockerService, wahaService);

// Start bot
await bot.start();
```

## Adding New Commands

To add a new command:

1. Create a new file in `src/commands/` (e.g., `restart.ts`)
2. Export a `register*Command` function that takes the bot and required services
3. Register command handlers using `bot.command()`
4. Handle errors gracefully and provide user-friendly error messages
5. Add JSDoc comments for documentation
6. Import and call the register function in your main application file

Example:

```typescript
import type { Bot } from 'grammy';
import type { DockerService } from '../services/docker.js';

/**
 * Register the /restart command handler
 */
export function registerRestartCommand(
  bot: Bot,
  dockerService: DockerService,
): void {
  bot.command('restart', async (ctx) => {
    try {
      // Command implementation
      await ctx.reply('Container restarted successfully');
    } catch (error) {
      await ctx.reply('❌ Failed to restart container');
    }
  });
}
```
