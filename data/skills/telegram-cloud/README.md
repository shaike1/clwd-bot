# Telegram Cloud Storage

A CLI tool for using Telegram as unlimited cloud storage through your Clawdbot.

## Features

- 📤 Upload any file to Telegram
- 📥 Download files by ID
- 📋 List all stored files
- 🗑️ Delete files from storage
- 💾 Track your files locally

## Installation

The skill is already installed at `/home/node/clawd/skills/telegram-cloud`.

## Setup

1. Get a bot token from [@BotFather](https://t.me/BotFather)
2. Set environment variables:

```bash
export TELEGRAM_BOT_TOKEN="your_bot_token_here"
export TELEGRAM_PHONE_NUMBER="your_phone_number"  # Optional: defaults to configured chat
```

3. Start a chat with your bot on Telegram and send `/start`

## Usage

### Upload a file

```bash
node telegram-cloud.js upload /path/to/file.jpg
```

### Download a file

```bash
node telegram-cloud.js download <file_id> [/path/to/save.jpg]
```

### List stored files

```bash
node telegram-cloud.js list
```

### Delete a file

```bash
node telegram-cloud.js delete <file_id>
```

## Storage

- Files are stored in Telegram's Saved Messages
- Metadata is tracked locally in `.storage.json`
- File IDs are used for identification

## Notes

- Telegram provides free unlimited storage (2GB per file)
- Your phone number is used as the storage identifier
- Files can be accessed from any Telegram app
