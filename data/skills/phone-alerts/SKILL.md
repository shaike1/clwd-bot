---
name: phone-alerts
description: Make phone calls and send SMS via Telnyx - for emergency alerts, notifications, and voice messages.
homepage: https://www.telnyx.com
metadata: {"clawdbot":{"emoji":"📞","requires":{"bins":["node","npm"],"env":["CALLME_TELNYX_API_KEY","CALLME_TELNYX_PHONE_NUMBER","CALLME_USER_PHONE_NUMBER"]},"install":[{"id":"npm","kind":"npm","package":"telnyx","bins":["node"],"label":"Install Telnyx SDK"}]}
---

# Phone Alerts Skill

Make phone calls and send SMS messages via Telnyx. Uses Google Cloud TTS/STT for voice.

## Setup

### 1. Get Telnyx Credentials

1. Create account at [portal.telnyx.com](https://portal.telnyx.com)
2. Buy a phone number (~$1/month)
3. Get your API Key from [Account Settings > API Keys](https://portal.telnyx.com/#/app/api-keys)

### 2. Set Environment Variables

Add to `~/.clawdbot/clawdbot.json`:

```json
{
  "env": {
    "CALLME_TELNYX_API_KEY": "your-api-key",
    "CALLME_TELNYX_PHONE_NUMBER": "+15551234567",
    "CALLME_USER_PHONE_NUMBER": "+15559876543"
  }
}
```

### 3. Webhook Server (for receiving calls)

You need a public HTTPS URL for Telnyx webhooks. Use Tailscale Funnel:

```bash
tailscale funnel 8080
```

Then update Telnyx app settings with your funnel URL: `https://your-funnel-url.ts.net`

## Usage

### Make Phone Call (speak message)
```bash
# Call and speak message
node call.js "Hello, this is an alert!"

# Call with Hebrew TTS
node call.js "שלום, זוהי התראה חשובה"

# Call and ask for confirmation (press any key)
node call.js --confirm "Task completed, press any key to confirm"
```

### Send SMS
```bash
# Send text message
node sms.js "Hello, this is a notification"

# Send in Hebrew
node sms.js "הודעה חשובה"
```

### Emergency Alerts
```bash
# Emergency call (repeats until answered)
node call.js --emergency "URGENT: Please check the system immediately"

# SMS emergency alert
node sms.js --urgent "EMERGENCY: System failure detected"
```

## Voice Features

- **Text-to-Speech**: Google Cloud TTS (Hebrew & English)
- **Speech-to-Text**: Google Cloud STT (for interactive calls)
- **Interactive**: Can ask user to press keys for confirmation

## Examples

```bash
# Call when task completes
node call.js "Task finished successfully"

# Morning reminder
node call.js --confirm "Good morning! Time to start your day"

# Send delivery notification
node sms.js "Your package has arrived"

# System alert
node call.js --emergency "Server is down! Please check immediately"
```

## Notes

- Uses existing Google Cloud TTS/STT credentials
- Phone numbers must be in E.164 format (+CountryCodeNumber)
- Calls may take 10-30 seconds to connect
- SMS is usually delivered in seconds
