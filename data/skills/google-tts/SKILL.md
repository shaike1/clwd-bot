---
name: google-tts
description: Generate speech from text using Google Text-to-Speech (gTTS). Supports multiple languages including Hebrew. Use when the user wants to convert text to audio, speak a message, or generate voice announcements.
metadata: {"clawdbot":{"emoji":"🔊","requires":{"bins":["python3","pip3"]}}}
---

# Google TTS (Text-to-Speech)

Generate speech from text using Google's free Text-to-Speech API.

## Setup

Install the required Python package:

```bash
pip3 install gTTS
```

## Usage

### Basic Usage

```bash
# Generate and play speech
bash /home/node/clawd/skills/google-tts/speak.sh "Hello world" "en"

# Hebrew text
bash /home/node/clawd/skills/google-tts/speak.sh "שלום לכולם" "he"

# Save to file
bash /home/node/clawd/skills/google-tts/speak.sh "Hello" "en" "/tmp/output.mp3"
```

### Languages

- `iw` - Hebrew (עברית) - Note: Use `iw` not `he`
- `en` - English
- `es` - Spanish
- `fr` - French
- `de` - German
- `ru` - Russian
- `ar` - Arabic
- And many more...

**Note:** Hebrew uses the old language code `iw` (ISO 639-1) instead of `he`.

See full list: https://gtts.readthedocs.io/en/latest/module.html#languages

## Scripts

### speak.sh

Convert text to speech and optionally play it.

**Arguments:**
1. `text` - The text to speak
2. `lang` - Language code (default: `en`)
3. `output` - Optional output file path (default: auto-generated temp file)

**Examples:**

```bash
# Speak Hebrew text
./speak.sh "תכל להכריז ברמקול מזל טוב לשירה" "he"

# Speak English text
./speak.sh "Happy birthday Shira!" "en"

# Save to file only (don't play)
./speak.sh "Hello world" "en" "/tmp/hello.mp3"
```

## Natural Language Triggers

Use this skill when the user says:
- "Say [message]"
- "Speak [message]"
- "Tell [someone] that [message]"
- "Announce [message]"
- "שלח הודעה קולית"
- "דבר [משהו]"
- "הכרז [משהו] ברמקול"
- "אמור [משהו]"

## Integration with Other Tools

### Home Assistant

After generating the audio, you can play it through Home Assistant:

```bash
# Generate audio
OUTPUT=$(bash /home/node/clawd/skills/google-tts/speak.sh "שלום" "he" "/tmp/message.mp3")

# Play via Home Assistant (if configured)
# ha tts.google_translate_say "שלום" "he"
```

### WhatsApp

Send voice messages via WhatsApp:

```bash
# Generate audio
bash /home/node/clawd/skills/google-tts/speak.sh "שלום" "he" "/tmp/message.mp3"

# Send via WhatsApp (requires wacli or similar)
# wacli send-audio /tmp/message.mp3 +972525173322
```

## Limitations

- Max 200 characters per request (gTTS limitation)
- Requires internet connection
- No API key needed (uses public Google Translate TTS)
- Quality is decent but not studio-quality

## Advanced Usage

### Speed Adjustment

```bash
# Fast speech
bash /home/node/clawd/skills/google-tts/speak.sh "Hello" "en" | mpg123 -q -s 1.3 -

# Slow speech
bash /home/node/clawd/skills/google-tts/speak.sh "Hello" "en" | mpg123 -q -s 0.7 -
```

### Multiple Languages

```bash
# Mixed message
bash /home/node/clawd/skills/google-tts/speak.sh "Shalom, hello world!" "en"
```

## Troubleshooting

### If audio doesn't play:

Install mpg123 for MP3 playback:

```bash
apt-get update && apt-get install -y mpg123
```

Or use VLC, ffplay, or any other MP3 player.

### If Hebrew sounds wrong:

Make sure you're using `he` as the language code and that the text is proper Hebrew without mixed characters.

## Notes

- Files are saved to `/tmp/` by default
- Generated files are named with timestamp to avoid conflicts
- Consider cleaning up old files from `/tmp/` periodically
