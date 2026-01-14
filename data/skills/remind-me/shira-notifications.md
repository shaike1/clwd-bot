# Shira Notifications Setup

## Voice Assistant Preview Speaker

To enable voice assistant preview speaker for Shira's notifications:

### Home Assistant Entities

Possible media_player entities:
- `media_player.google_home_mini` - Google Home Mini
- `media_player.google_nest_hub` - Google Nest Hub
- `media_player.google_assistant_speaker` - Generic Google Assistant speaker
- `media_player.shira_speaker` - Shira's dedicated speaker

### Enable in Configuration

To enable preview speaker, add to `~/.clawdbot/clawdbot.json`:

```json
{
  "voice_assistant": {
    "preview_speaker": "media_player.google_home_mini",
    "enabled": true
  }
}
```

## Shira's Notifications

### Birthday
- **Date:** January 9
- **Time:** 14:50
- **Cron Job:** Configured ✅
- **Message:** "תכל להכריז ברמקול! מזל טוב לשירה!"

### Door Reminder
- **Time:** 16:41 (every day)
- **Cron Job:** Pending
- **Message:** "תכל להכריז ברמקול!"

## Testing

To test voice output:

```bash
# Via Google Cloud TTS
bash /home/node/clawd/skills/google-cloud-tts/scripts/tts.sh "הודעה בדיקה" "/tmp/test.mp3" "he-IL-Wavenet-A"

# Via Home Assistant (if connected)
curl -X POST "http://ha.right-api.com/api/services/tts/google_translate_say" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"entity_id":"media_player.google_home_mini","message":"הודעה בדיקה"}'
```

## Current Status

- ✅ Google Cloud TTS - Working
- ✅ Google Cloud STT - Working
- ✅ Hebrew Support - Working
- ✅ Audio Files Generated - Working
- ⏳ Home Assistant TTS - Need connection details
- ⏳ WhatsApp Voice Messages - Need API fix
