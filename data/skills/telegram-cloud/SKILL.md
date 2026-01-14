---
name: telegram-cloud
description: Upload, download, and manage files in Telegram cloud storage using your phone number as storage ID.
---

# Telegram Cloud

Store and retrieve files using Telegram as unlimited cloud storage. Your phone number is your storage identifier.

## Setup

1. Set environment variables:
   ```bash
   export TELEGRAM_BOT_TOKEN="your-bot-token"
   export TELEGRAM_PHONE_NUMBER="+972500000000"  # Your phone number
   ```

2. Get a bot token from [@BotFather](https://t.me/BotFather)

## Commands

### Upload a file
```bash
telegram-cloud upload /path/to/file.jpg
```

### Download a file
```bash
telegram-cloud download <file_id> /path/to/save.jpg
```

### List files
```bash
telegram-cloud list
```

### Delete a file
```bash
telegram-cloud delete <file_id>
```

## Features

- 📤 Upload any file type
- 📥 Download files by ID
- 📋 List all stored files
- 🗑️ Delete files
- 📱 Uses your phone number as unique storage ID

## Notes

- Telegram provides unlimited free storage
- Files are stored in Saved Messages
- Use the bot to manage your cloud storage
