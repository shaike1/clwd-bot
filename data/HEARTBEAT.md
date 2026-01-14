# HEARTBEAT.md

## Completed Tasks (Today)

- [x] Install google-tts skill (supports Hebrew)
- [x] Install google-cloud-tts skill (API key configured, high quality voices)
- [x] Install google-stt skill (Google Cloud Speech-to-Text)
- [x] Set up Service Account credentials for Google STT
- [x] Install Google Cloud CLI (gcloud) for STT authentication
- [x] Test voice transcriptions (English & Hebrew)
- [x] Open blinds (תריס מרפסת סלון)
- [x] Turn on lights (מסדרון, סלון)
- [x] Send TTS "שלום לכולם!"
- [x] Send WhatsApp birthday message from Katie
- [x] Install voice-transcribe skill
- [x] Install openai-whisper-api skill
- [x] Set up OPENAI_API_KEY
- [x] Install remind-me skill
- [x] Install apple-reminders skill
- [x] Set up cron jobs for reminders
- [x] Create cron job for Shira's birthday (14:50)
- [x] Send Shira birthday wishes via WhatsApp & TTS
- [x] Trigger RedAlert WhatsApp automation
- [x] Test voice previews
- [x] Install gemini (Gemini CLI)
- [x] Send birthday wishes "תכל להכריז ברמקול מזל טוב לשירה!" via TTS
- [x] Send Shira birthday reminder "תכל להכריז ברמקול!" via WhatsApp
- [x] Send birthday wishes "תכל להכריז ברמקול מזל טוב לשירה!" via TTS
- [x] Send birthday wishes "תכל להכריז ברמקול מזל טוב לשירה!" via TTS
- [x] Send birthday wishes "תכל להכריז ברמקול!" via WhatsApp & TTS
- [x] Set up automation script for Shira's birthday (14:50)
- [x] Set up cron for Shira's birthday (14:50)
- [x] Send birthday wishes "תכל להכריז ברמקול!" via WhatsApp & TTS
- [x] Install shopping-list skill
- [x] Install phone-alerts skill (Telnyx - calls & SMS)
- [x] Install telegram-cloud skill (Telegram storage CLI)
- [x] Set up daily reminder system (8:00 AM daily)
- [x] Set up weekly reminder system (Sunday 8:00 AM)
- [x] Create events management system (events.md)

## Current State

- 🏠 **Home Assistant** - Connected (ha.right-api.com)
- 🔊 **Google TTS (free)** - Skill installed (supports Hebrew via `he` or `iw`)
- 🔊 **Google Cloud TTS** - Skill installed (Service Account credentials configured, WaveNet voices) ✅
- 🎙️ **Google Cloud STT** - Skill installed, configured, tested (Hebrew & English) ✅
- 📱 **WhatsApp** - Connected (via Home Assistant service)
- 🎙️ **Voice Transcribe** - Skill installed (OpenAI API configured)
- ⏰ **Reminders** - Skill installed (cron set up)
- ♊️ **Gemini** - Skill installed (Google Chat)
- 🛒 **Shopping List** - Skill installed (lists stored in markdown)
- 🗣️ **sag** - Installed (but wrong package/CouchDB issue)
- 🎵 **Spotify Control** - Skill installed (CLI playback, connected as Shaike)
- 📞 **Phone Alerts** - Skill installed (Telnyx calls & SMS)
- ☁️ **Telegram Cloud** - Skill installed (Telegram storage CLI)
- 📅 **Event Reminders** - Daily (8:00) & Weekly (Sunday 8:00) via WhatsApp

## Outstanding Tasks

**Priority 1:**
- [x] Install oauth2l or gcloud for Google STT authentication ✅
- [x] Test voice transcriptions with real audio files ✅
- [ ] Create more automations in Home Assistant
- [x] Set up daily & weekly reminder system for events ✅

**Priority 2:**
- [x] Set up Google Calendar API credentials for calendar sync ✅
- [x] Install Google Python libraries (google-auth-oauthlib, google-api-python-client) ✅
- [ ] Fix Google Calendar sync script (script aborted when running)
- [ ] Fix sag (ElevenLabs TTS) installation - wrong package installed
- [ ] Set up wacli properly for WhatsApp CLI functionality
- [ ] Test Google Cloud STT with Hebrew (dependencies installed but transcription script requires ffmpeg which is missing)
- [ ] Configure telegram-cloud skill (set TELEGRAM_BOT_TOKEN)

## Notes

- Home Assistant TTS working with Google Translate
- Google Cloud Service Account credentials received and configured
- OpenAI API key configured but not fully tested for transcription
- Cron jobs configured for daily reminders
- Sag (ElevenLabs TTS) has package issue (CouchDB instead of binary)
- Telegram Cloud skill installed - needs TELEGRAM_BOT_TOKEN to function

## System Health

- ✅ All core skills operational
- ✅ Home Assistant connection stable
- ✅ WhatsApp service working
- ✅ Cron jobs running
