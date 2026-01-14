# Clawdbot Monitor

A robust monitoring service for Clawdbot that provides real-time alerts, remote control, and system health tracking through Telegram.

## Overview

Clawdbot Monitor is a standalone service that watches your Clawdbot deployment and WhatsApp connections. It sends instant Telegram notifications when issues arise and provides remote management commands for troubleshooting and control.

### Key Features

- Real-time Docker container health monitoring
- WhatsApp session connectivity tracking
- System resource usage alerts (CPU, memory)
- Remote container restart and log viewing
- WhatsApp QR code retrieval via Telegram
- Daily system status summaries
- Alert deduplication and cooldown management
- Secure access control via Telegram user ID whitelist

## Prerequisites

- **Node.js 22+** - Runtime environment
- **Docker & Docker Compose** - Container management
- **Telegram Bot Token** - Get from [@BotFather](https://t.me/BotFather)
- **WAHA API Access** - WhatsApp HTTP API service
- **Docker socket access** - Usually `/var/run/docker.sock`

## Installation

### 1. Clone and Setup

```bash
cd clawdbot-monitor
npm install
```

### 2. Configure the Monitor

Edit `config/monitor.json` to match your environment:

```json
{
  "telegram": {
    "botToken": "${TELEGRAM_BOT_TOKEN}",
    "allowedUserIds": [123456789]
  },
  "docker": {
    "socketPath": "/var/run/docker.sock",
    "monitorContainers": ["clawdbot", "waha"]
  },
  "waha": {
    "baseUrl": "${WAHA_BASE_URL}",
    "apiKey": "${WAHA_API_KEY}",
    "session": "default"
  },
  "monitoring": {
    "containerCheck": 30,
    "whatsappCheck": 60,
    "resourceCheck": 45
  },
  "thresholds": {
    "cpuPercent": 80,
    "memoryPercent": 85,
    "diskPercent": 90,
    "restartCountThreshold": 3
  },
  "alerts": {
    "enabled": true,
    "cooldownSeconds": 300
  }
}
```

### 3. Set Environment Variables

Create a `.env` file or export these variables:

```bash
# Required: Telegram bot token from @BotFather
export TELEGRAM_BOT_TOKEN="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz"

# Required: WAHA service details
export WAHA_BASE_URL="http://waha:3000"
export WAHA_API_KEY="your-waha-api-key"
```

### 4. Get Your Telegram User ID

Chat with [@userinfobot](https://t.me/userinfobot) on Telegram to get your numeric user ID, then add it to the `allowedUserIds` array in `config/monitor.json`.

## Configuration Guide

### Telegram Settings

```json
"telegram": {
  "botToken": "${TELEGRAM_BOT_TOKEN}",
  "allowedUserIds": [123456789, 987654321]
}
```

- **botToken**: Your bot token from [@BotFather](https://t.me/BotFather)
- **allowedUserIds**: Array of Telegram user IDs authorized to control the bot

### Docker Settings

```json
"docker": {
  "socketPath": "/var/run/docker.sock",
  "monitorContainers": ["clawdbot", "waha", "redis"]
}
```

- **socketPath**: Path to Docker socket (default: `/var/run/docker.sock`)
- **monitorContainers**: List of container names to monitor

### WAHA Settings

```json
"waha": {
  "baseUrl": "http://waha:3000",
  "apiKey": "${WAHA_API_KEY}",
  "session": "default"
}
```

- **baseUrl**: URL of your WAHA service
- **apiKey**: WAHA API key for authentication
- **session**: WhatsApp session name to monitor

### Monitoring Intervals

```json
"monitoring": {
  "containerCheck": 30,
  "whatsappCheck": 60,
  "resourceCheck": 45
}
```

- **containerCheck**: Container health check interval (seconds)
- **whatsappCheck**: WhatsApp session check interval (seconds)
- **resourceCheck**: Resource usage check interval (seconds)

### Alert Thresholds

```json
"thresholds": {
  "cpuPercent": 80,
  "memoryPercent": 85,
  "diskPercent": 90,
  "restartCountThreshold": 3
}
```

- **cpuPercent**: CPU usage alert threshold (0-100)
- **memoryPercent**: Memory usage alert threshold (0-100)
- **diskPercent**: Disk usage alert threshold (0-100)
- **restartCountThreshold**: Alert after N container restarts

### Alert Configuration

```json
"alerts": {
  "enabled": true,
  "cooldownSeconds": 300
}
```

- **enabled**: Master switch for all alerts
- **cooldownSeconds**: Minimum time between duplicate alerts

## Usage

### Local Development

Run the monitor in development mode with hot reload:

```bash
npm run dev
```

### Production Build

Compile TypeScript to JavaScript:

```bash
npm run build
npm start
```

### Docker Deployment

Deploy using Docker Compose:

```bash
# Set environment variables
export TELEGRAM_BOT_TOKEN="your-token"
export WAHA_API_KEY="your-api-key"

# Start the monitor
docker-compose up -d

# View logs
docker-compose logs -f clawdbot-monitor

# Stop the monitor
docker-compose down
```

## Available Commands

Interact with the monitor via Telegram by sending these commands to your bot:

### `/status`

View current system status including:
- Docker container states
- WhatsApp session connectivity
- Resource usage statistics

```
Example output:
🐳 Docker Status
✅ clawdbot: Up 2 hours
✅ waha: Up 2 hours

💬 WhatsApp Status
✅ default: WORKING
Account: My Name (+1234567890)
```

### `/restart <container>`

Restart a specific Docker container or all monitored containers:

```
/restart clawdbot          # Restart clawdbot container
/restart waha              # Restart WAHA container
/restart all               # Restart all monitored containers
```

### `/logs <container>`

View the last 50 lines of logs from a container:

```
/logs clawdbot            # View clawdbot logs
/logs waha                # View WAHA logs
```

### `/qr`

Get the WhatsApp QR code for authentication:

```
/qr                       # Returns QR code image if available
```

### `/start`

Display welcome message and available commands.

### `/help`

Show detailed help for all commands.

## Monitoring Features

### Container Health Checks (30s default)

Monitors Docker containers for:
- Container state (running, stopped, restarting)
- Health check status
- Restart counts and patterns

Alerts are sent when:
- Container stops unexpectedly
- Container enters unhealthy state
- Container restart count exceeds threshold

### WhatsApp Session Monitoring (60s default)

Tracks WhatsApp session connectivity:
- Session connection status
- Account information
- QR code requirements

Alerts are sent when:
- Session disconnects
- Authentication is required
- Session enters error state

### Resource Usage Monitoring (45s default)

Monitors system resources per container:
- CPU usage percentage
- Memory usage and limits
- Resource trends over time

Alerts are sent when:
- CPU usage exceeds threshold (default: 80%)
- Memory usage exceeds threshold (default: 85%)
- Resources remain high for extended periods

### Daily Summary Reports (9:00 AM)

Automatic daily summary includes:
- Status of all monitored containers
- WhatsApp session health
- Recent alerts and issues
- System uptime statistics

### Alert System

Intelligent alert management:
- **Deduplication**: Same alerts are grouped within cooldown period
- **Cooldown**: Prevents alert spam (default: 5 minutes)
- **Severity Levels**: Info, Warning, Critical
- **Multi-user Support**: Sends to all authorized users
- **Startup Notifications**: Confirms monitor is running

## Troubleshooting

### Bot Not Responding

**Symptom**: Bot doesn't respond to commands

**Solutions**:
1. Verify bot token is correct in `config/monitor.json`
2. Check your user ID is in `allowedUserIds` array
3. Ensure bot is started: `docker-compose logs clawdbot-monitor`
4. Verify network connectivity to Telegram

### Docker Socket Permission Denied

**Symptom**: `Error: connect EACCES /var/run/docker.sock`

**Solutions**:
```bash
# Option 1: Add docker socket permissions
sudo chmod 666 /var/run/docker.sock

# Option 2: Run container with docker group access
# Add to docker-compose.yml:
group_add:
  - docker
```

### WAHA Connection Failed

**Symptom**: WhatsApp status shows "Failed to retrieve"

**Solutions**:
1. Verify WAHA service is running: `docker ps | grep waha`
2. Check WAHA base URL is correct and accessible
3. Verify WAHA API key is valid
4. Test connection: `curl -H "X-Api-Key: $WAHA_API_KEY" $WAHA_BASE_URL/api/sessions`

### Environment Variables Not Loading

**Symptom**: `Missing required environment variable: TELEGRAM_BOT_TOKEN`

**Solutions**:
1. Check `.env` file exists and contains variables
2. Use `docker-compose --env-file .env up` explicitly
3. Export variables in shell before running: `export TELEGRAM_BOT_TOKEN="..."`
4. Verify no typos in variable names (case-sensitive)

### Alerts Not Sending

**Symptom**: No alerts received despite issues

**Solutions**:
1. Check `alerts.enabled` is `true` in config
2. Verify user ID in `allowedUserIds` array
3. Check cooldown hasn't suppressed alerts
4. Review monitor logs: `docker-compose logs clawdbot-monitor | grep ALERT`

### Container Not Found

**Symptom**: `/restart` or `/logs` returns "Container not found"

**Solutions**:
1. Check container name is in `monitorContainers` array
2. Verify container exists: `docker ps -a`
3. Use exact container name (case-sensitive)
4. Ensure clawdbot-monitor is on same Docker network

## Log Locations

- **Development**: Console output via `npm run dev`
- **Docker**: `docker-compose logs clawdbot-monitor`
- **Production Build**: stdout when running `npm start`

View logs with timestamps:
```bash
docker-compose logs -f --timestamps clawdbot-monitor
```

Filter logs by level:
```bash
docker-compose logs clawdbot-monitor | grep ERROR
docker-compose logs clawdbot-monitor | grep ALERT
```

## Security Considerations

### Access Control

- Only users in `allowedUserIds` can control the bot
- Never share your bot token publicly
- Rotate API keys regularly
- Use environment variables for sensitive data

### Docker Socket Access

The monitor requires access to `/var/run/docker.sock` to manage containers. This grants significant privileges:

- Only run in trusted environments
- Consider read-only socket access if restart functionality isn't needed
- Use Docker socket proxies for additional security

### Network Isolation

- Monitor runs on `clawdbot_default` network
- Can only access containers on the same network
- Consider separate networks for additional isolation

### Configuration Security

- Never commit `config/monitor.json` with real credentials
- Use environment variables for all sensitive data
- Set appropriate file permissions: `chmod 600 config/monitor.json`

## Architecture

```
┌─────────────────────────────────────────┐
│         Clawdbot Monitor                │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │     Telegram Bot (grammy)        │  │
│  │  - Command handlers              │  │
│  │  - Alert delivery                │  │
│  └───────────┬──────────────────────┘  │
│              │                          │
│  ┌───────────┴──────────────────────┐  │
│  │   Monitoring Scheduler (croner)  │  │
│  │  - Container health checks       │  │
│  │  - WhatsApp session checks       │  │
│  │  - Resource monitoring           │  │
│  │  - Daily summaries               │  │
│  └───┬──────────────────┬───────────┘  │
│      │                  │               │
│  ┌───┴──────────┐  ┌────┴──────────┐  │
│  │ DockerService│  │  WAHAService  │  │
│  └───┬──────────┘  └────┬──────────┘  │
└──────┼─────────────────┼──────────────┘
       │                 │
       │                 │
┌──────┴──────────┐ ┌───┴─────────────┐
│  Docker Socket  │ │   WAHA API      │
│  /var/run/...   │ │   http://...    │
└─────────────────┘ └─────────────────┘
```

## License

MIT - See main Clawdbot repository for details

## Support

- Documentation: [docs.clawd.bot](https://docs.clawd.bot)
- Issues: Report via GitHub Issues
- Community: Join the Clawdbot community discussions
