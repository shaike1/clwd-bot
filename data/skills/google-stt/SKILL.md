---
name: google-stt
description: Transcribe audio files using Google Cloud Speech-to-Text API. Supports 125+ languages including Hebrew. Use when the user wants to transcribe voice messages, audio files, or convert speech to text.
metadata: {"clawdbot":{"emoji":"🎙️","requires":{"bins":["python3","pip3"],"env":["GOOGLE_APPLICATION_CREDENTIALS"]},"primaryEnv":"GOOGLE_APPLICATION_CREDENTIALS"}}
---

# Google Cloud Speech-to-Text

Transcribe audio files using Google Cloud's powerful Speech-to-Text API.

## Setup

### 1. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing one
3. Enable the Speech-to-Text API:
   - Go to "APIs & Services" → "Library"
   - Search for "Cloud Speech-to-Text API"
   - Click "Enable"

### 2. Create Service Account Key

1. Go to "IAM & Admin" → "Service Accounts"
2. Click "Create Service Account"
3. Give it a name (e.g., `clawdbot-stt`)
4. Click "Create"
5. Grant "Editor" or "Speech-to-Text Admin" role
6. Click "Done"
7. Click on the service account you created
8. Go to "Keys" tab → "Add Key" → "Create New Key"
9. Choose "JSON" and download the file

### 3. Set Up Credentials

```bash
# Option 1: Environment variable (recommended)
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/keyfile.json"

# Option 2: Save to ~/.clawdbot/clawdbot.json
# Add to skills.google-stt.credentials: "/path/to/keyfile.json"
```

### 4. Install Required Packages

```bash
pip3 install --break-system-packages google-cloud-speech
```

## Usage

### Basic Transcription

```bash
# Transcribe an audio file
bash /home/node/clawd/skills/google-stt/transcribe.sh /path/to/audio.wav

# Specify language (Hebrew)
bash /home/node/clawd/skills/google-stt/transcribe.sh /path/to/audio.wav "he"

# Auto-detect language
bash /home/node/clawd/skills/google-stt/transcribe.sh /path/to/audio.wav "auto"
```

### Supported Audio Formats

- **WAV** (PCM, best for accuracy)
- **FLAC** (lossless compression)
- **OGG** (Opus, recommended)
- **MP3** (lower accuracy)
- **WEBM** (with Opus audio)
- **M4A**, **MP4** (AAC)

Best results with:
- Sample rate: 16000Hz or higher
- Bit depth: 16-bit
- Mono audio

### Language Codes

- `he` - Hebrew (עברית)
- `en` - English
- `ar` - Arabic
- `ru` - Russian
- `fr` - French
- `es` - Spanish
- `de` - German
- `auto` - Auto-detect (works best with clear speech)

Full list: https://cloud.google.com/speech-to-text/docs/speech-to-text-supported-languages

## Scripts

### transcribe.sh

Transcribe an audio file to text.

**Arguments:**
1. `audio_file` - Path to audio file
2. `lang` - Language code (default: `en`)
3. `output` - Optional output file (default: stdout)

**Examples:**

```bash
# Basic
./transcribe.sh voice-message.wav

# Hebrew
./transcribe.sh hebrew-message.wav "he"

# Save to file
./transcribe.sh message.wav "he" /tmp/transcript.txt

# Auto-detect language
./transcribe.sh mixed-message.wav "auto"
```

## Integration with Other Tools

### WhatsApp Voice Messages

```bash
# When receiving a voice message from WhatsApp:
# 1. Save the audio file
# 2. Transcribe it
TRANSCRIPT=$(bash /home/node/clawd/skills/google-stt/transcribe.sh /tmp/voice.ogg "he")

# 3. Process the text (e.g., add to shopping list, set reminder)
```

### Process Multiple Files

```bash
for file in /tmp/voice-*.ogg; do
    echo "Processing: $file"
    bash /home/node/clawd/skills/google-stt/transcribe.sh "$file" "he"
done
```

## Advanced Options

### Enhanced Models

For better accuracy, you can use enhanced models:

```bash
# Use phone call model
bash /home/node/clawd/skills/google-stt/transcribe.sh call-recording.wav "en" "" "phone_call"

# Use video model
bash /home/node/clawd/skills/google-stt/transcribe.sh video-audio.wav "en" "" "video"
```

### Automatic Punctuation

```bash
# Enable automatic punctuation (if configured)
# Add `enable_automatic_punctuation: true` to the script
```

### Speaker Diarization

Detect different speakers (beta feature):

```bash
bash /home/node/clawd/skills/google-stt/transcribe.sh meeting.wav "en" "" "default" true
```

## Limitations

- **Free tier**: 60 minutes/month
- **File size**: Max 100MB (longer files need to be split)
- **Duration**: Up to 480 minutes via long-running recognition
- **Rate limits**: Depends on your GCP plan

## Natural Language Triggers

Use this skill when the user:
- Sends a voice message
- Says "transcribe this"
- Mentions "voice memo" or "audio file"
- Asks to "convert speech to text"
- Wants to process audio input

## Troubleshooting

### "Could not automatically determine credentials"

Make sure you set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable:

```bash
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/keyfile.json"
```

### "Invalid audio format"

Convert to WAV format:

```bash
ffmpeg -i input.mp3 -ar 16000 -ac 1 output.wav
```

### Poor transcription quality

- Use a better audio format (WAV/FLAC)
- Increase sample rate to 16000Hz or higher
- Use mono audio
- Speak clearly and minimize background noise
- Specify the correct language code

## Pricing (2024)

- **Free**: 60 minutes/month
- **Standard**: $0.006 per 15 seconds ($2.40/hour)
- **Enhanced**: $0.009 per 15 seconds ($3.60/hour)

Always check [current pricing](https://cloud.google.com/speech-to-text/pricing).

## Notes

- Credentials file contains sensitive data - keep it secure
- The script uses synchronous recognition for files under 1 minute
- For longer files, consider using asynchronous recognition
- Best results with clear, noise-free audio in the specified language
