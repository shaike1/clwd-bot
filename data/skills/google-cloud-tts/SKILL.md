---
name: google-cloud-tts
description: Generate high-quality speech from text using Google Cloud Text-to-Speech API. Supports 100+ voices and languages including Hebrew. Use when the user wants text-to-speech with professional quality voices.
metadata: {"clawdbot":{"emoji":"🔊","requires":{"bins":["curl","python3","base64"]}}}
---

# Google Cloud Text-to-Speech

Generate professional-quality speech from text using Google Cloud's Text-to-Speech API.

## Setup

The API key is already configured in the script.

For advanced usage or if the API key changes, update the `GOOGLE_TTS_API_KEY` variable in `scripts/tts.sh`.

## Usage

### Basic Usage

```bash
# Generate speech and save to file
bash /home/node/clawd/skills/google-cloud-tts/scripts/tts.sh "Hello world" "/tmp/hello.mp3" "en-US"

# Hebrew speech
bash /home/node/clawd/skills/google-cloud-tts/scripts/tts.sh "שלום עולם" "/tmp/shalom.mp3" "he-IL"

# Use default output
bash /home/node/clawd/skills/google-cloud-tts/scripts/tts.sh "Hello" "" "en-US"
```

### Voices

**Note:** Use the full voice name for specific voices. The script will automatically extract the language code.

**Hebrew Voices:**
- `he-IL-Wavenet-A` - קול טבעי (אישה)
- `he-IL-Wavenet-B` - קול טבעי (גבר)
- `he-IL-Wavenet-C` - קול טבעי (אישה)
- `he-IL-Standard-A` - קול רגיל

**English Voices:**
- `en-US-Wavenet-A` - American English (High quality)
- `en-GB-Standard-A` - British English
- `en-US-Standard-A` - American English (Standard)

**Language Codes (for quick use):**
- `he-IL` - Hebrew (עברית)
- `en-US` - English (US)
- `en-GB` - English (UK)

See full list: https://cloud.google.com/text-to-speech/docs/voices

### Audio Formats

- `MP3` - Most compatible
- `OGG_OPUS` - Better quality, smaller size
- `WAV` - Uncompressed
- `LINEAR16` - Raw PCM

## Scripts

### tts.sh

Generate speech from text.

**Arguments:**
1. `text` - Text to speak (max 5000 chars)
2. `output` - Output file path (default: auto-generated temp file)
3. `voice` - Voice name (default: `he-IL-Wavenet-A`)
4. `format` - Audio format (default: `MP3`)

**Examples:**

```bash
# Hebrew with default voice
./tts.sh "מזל טוב לשירה" "/tmp/shira.mp3"

# English with specific voice
./tts.sh "Hello world" "/tmp/hello.mp3" "en-US-Wavenet-A"

# Save as OGG for better quality
./tts.sh "שלום" "/tmp/shalom.ogg" "he-IL-Wavenet-A" "OGG_OPUS"

# Get the output file path
OUTPUT=$(./tts.sh "Hello" "" "en-US")
```

## Voice Parameters

### Speed
```bash
# Slow speech (0.25 - 4.0)
./tts.sh "Hello" "/tmp/slow.mp3" "en-US-Wavenet-A" "MP3" 0.8

# Fast speech
./tts.sh "Hello" "/tmp/fast.mp3" "en-US-Wavenet-A" "MP3" 1.2
```

### Pitch
```bash
# Higher pitch
./tts.sh "Hello" "/tmp/high.mp3" "en-US-Wavenet-A" "MP3" 1.0 2.0

# Lower pitch
./tts.sh "Hello" "/tmp/low.mp3" "en-US-Wavenet-A" "MP3" 1.0 -2.0
```

## Comparison: Google Cloud TTS vs gTTS

| Feature | Google Cloud TTS | gTTS |
|---------|------------------|------|
| Quality | Professional (WaveNet) | Basic |
| Hebrew Voices | Multiple (Wavenet A, B, C) | 1 voice |
| Speed Control | ✅ | ❌ |
| Pitch Control | ✅ | ❌ |
| Cost | Free tier + paid | Free |
| Auth | API Key | None |

## Pricing (2024)

- **Free tier**: 4 million characters/month
- **Standard voices**: $4 per 1 million characters
- **WaveNet voices**: $16 per 1 million characters

Check [current pricing](https://cloud.google.com/text-to-speech/pricing).

## Natural Language Triggers

Use this skill when the user:
- Wants to "say" or "speak" something
- Mentions "TTS" or "text to speech"
- Wants to generate voice announcements
- Needs high-quality speech output
- Asks to "tell" someone something via voice

## Integration Examples

### WhatsApp Voice Messages
```bash
# Generate audio
OUTPUT=$(./tts.sh "שלום, זה הודעה מהמערכת" "/tmp/message.mp3")

# Send via WhatsApp (requires wacli)
# wacli send-audio /tmp/message.mp3 +972525173322
```

### Home Assistant
```bash
# Generate audio
./tts.sh "מזל טוב לשירה" "/tmp/shira.mp3"

# Play via Home Assistant
# ha tts.google_translate_say "מזל טוב לשירה" "he"
```

### Save and Play
```bash
# Generate
OUTPUT=$(./tts.sh "Hello world" "" "en-US")

# Play if mpg123 available
if command -v mpg123 &> /dev/null; then
    mpg123 "$OUTPUT"
fi
```

## Troubleshooting

### "Invalid API key"
Make sure the API key in `tts.sh` is correct and has the Cloud Text-to-Speech API enabled.

### "Quota exceeded"
You've exceeded the free tier. Check your GCP quota:
https://console.cloud.google.com/iam-admin/quotas

### "Language not supported"
Check the language code. Use the format:
- `he-IL` for Hebrew
- `en-US` for English (US)
- `en-GB` for English (UK)

### "Text too long"
Split the text into chunks (max 5000 chars per request).

## Notes

- The API key is stored in the script
- For security, consider using environment variables instead
- WaveNet voices provide much better quality but use more quota
- The script automatically cleans up temporary files after 5 seconds
