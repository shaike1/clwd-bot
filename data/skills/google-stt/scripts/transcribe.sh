#!/bin/bash

# Google Cloud Speech-to-Text Transcription Script
# Usage: ./transcribe.sh <audio_file> [language] [output_file] [model] [diarize]

set -e

AUDIO_FILE="$1"
LANG="${2:-en}"
OUTPUT_FILE="${3:-}"
MODEL="${4:-default}"
DIARIZE="${5:-false}"

# Validate input
if [ -z "$AUDIO_FILE" ]; then
    echo "Error: Audio file is required"
    echo "Usage: $0 <audio_file> [language] [output_file] [model] [diarize]"
    echo ""
    echo "Examples:"
    echo "  $0 voice.wav"
    echo "  $0 voice.wav 'he'"
    echo "  $0 voice.wav 'he' /tmp/transcript.txt"
    echo "  $0 call.wav 'en' '' 'phone_call'"
    echo "  $0 meeting.wav 'en' '' 'default' true"
    exit 1
fi

# Check if audio file exists
if [ ! -f "$AUDIO_FILE" ]; then
    echo "Error: Audio file not found: $AUDIO_FILE"
    exit 1
fi

# Check if google-cloud-speech is installed
if ! python3 -c "import google.cloud.speech" 2>/dev/null; then
    echo "Error: google-cloud-speech is not installed."
    echo "Run: pip3 install --break-system-packages google-cloud-speech"
    exit 1
fi

# Check for credentials
if [ -z "$GOOGLE_APPLICATION_CREDENTIALS" ]; then
    # Check if credentials file is specified in clawdbot.json
    CREDS_PATH=$(python3 -c "import json; f = open('/home/node/.clawdbot/clawdbot.json'); c = json.load(f); f.close(); print(c.get('skills', {}).get('google-stt', {}).get('credentials', ''))" 2>/dev/null || echo "")

    if [ -n "$CREDS_PATH" ] && [ -f "$CREDS_PATH" ]; then
        export GOOGLE_APPLICATION_CREDENTIALS="$CREDS_PATH"
    else
        echo "Error: GOOGLE_APPLICATION_CREDENTIALS not set"
        echo ""
        echo "Please set your Google Cloud credentials:"
        echo "  export GOOGLE_APPLICATION_CREDENTIALS=\"/path/to/keyfile.json\""
        echo ""
        echo "Or add to ~/.clawdbot/clawdbot.json:"
        echo '  {"skills": {"google-stt": {"credentials": "/path/to/keyfile.json"}}}'
        exit 1
    fi
fi

# Build transcription command
python3 << EOF
import sys
import os
from google.cloud import speech
from google.cloud.speech import RecognitionConfig, StreamingRecognitionConfig

audio_file = "$AUDIO_FILE"
language_code = "$LANG"
output_file = "$OUTPUT_FILE"
model = "$MODEL"
diarize = "$DIARIZE".lower() == "true"

try:
    # Create client
    client = speech.SpeechClient()

    # Read audio file
    with open(audio_file, "rb") as f:
        audio_content = f.read()

    # Configure recognition
    config = RecognitionConfig(
        encoding=speech.RecognitionConfig.AudioEncoding.ENCODING_UNSPECIFIED,
        sample_rate_hertz=16000,
        language_code=language_code if language_code != "auto" else None,
        model=model,
        enable_automatic_punctuation=True,
        enable_word_time_offsets=True if diarize else False,
        diarization_config=speech.SpeakerDiarizationConfig(
            enable_speaker_diarization=True,
            min_speaker_count=2,
            max_speaker_count=10,
        ) if diarize else None,
    )

    # Transcribe
    response = client.recognize(config=config, audio={"content": audio_content})

    # Extract transcript
    transcript = ""
    for result in response.results:
        if result.alternatives:
            transcript += result.alternatives[0].transcript + "\n"

    # Output
    if output_file:
        with open(output_file, "w") as f:
            f.write(transcript)
        print(f"✅ Transcription saved to: {output_file}")
    else:
        print(transcript, end="")

    # Print stats
    if not output_file:
        print(f"\n\n📊 Transcribed {len(transcript)} characters")

except Exception as e:
    print(f"❌ Error: {e}", file=sys.stderr)
    sys.exit(1)
EOF
