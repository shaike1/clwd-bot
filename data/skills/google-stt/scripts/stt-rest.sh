#!/bin/bash

# Google Cloud Speech-to-Text Script (REST API with API key)
# Usage: ./stt-rest.sh <audio_file> [language] [output_file]

set -e

GOOGLE_STT_API_KEY="AIzaSyBY_Nw9raB1OiWHN6LaoR93Y0C-hPQp6AM"

AUDIO_FILE="$1"
LANG="${2:-he-IL}"
OUTPUT_FILE="${3:-}"

# Validate input
if [ -z "$AUDIO_FILE" ]; then
    echo "Error: Audio file is required"
    echo "Usage: $0 <audio_file> [language] [output_file]"
    exit 1
fi

# Check if audio file exists
if [ ! -f "$AUDIO_FILE" ]; then
    echo "Error: Audio file not found: $AUDIO_FILE"
    exit 1
fi

# Check if ffmpeg is available
FFMPEG=""
if command -v ffmpeg &> /dev/null; then
    FFMPEG="ffmpeg"
elif [ -f "/usr/bin/ffmpeg" ]; then
    FFMPEG="/usr/bin/ffmpeg"
elif [ -f "/usr/local/bin/ffmpeg" ]; then
    FFMPEG="/usr/local/bin/ffmpeg"
fi

# Create temp directory with unique name
TEMP_DIR=$(mktemp -d)
TEMP_WAV="$TEMP_DIR/audio.wav"
TEMP_JSON="$TEMP_DIR/request.json"
RESPONSE_JSON="$TEMP_DIR/response.json"

cleanup() {
    rm -rf "$TEMP_DIR"
}
trap cleanup EXIT

# Check if file is already a WAV with correct format
if file "$AUDIO_FILE" 2>/dev/null | grep -q "WAVE audio"; then
    cp "$AUDIO_FILE" "$TEMP_WAV"
else
    if [ -z "$FFMPEG" ]; then
        echo "Error: ffmpeg is not installed"
        exit 1
    fi
    $FFMPEG -i "$AUDIO_FILE" -ar 16000 -ac 1 -acodec pcm_s16le -y "$TEMP_WAV" 2>/dev/null
fi

if [ ! -f "$TEMP_WAV" ]; then
    echo "Error: Failed to process audio"
    exit 1
fi

# Build JSON payload using Python - write to temp file
python3 - "$TEMP_WAV" "$TEMP_JSON" "$LANG" << 'PYTHONEOF'
import sys
import json
import base64
import os

audio_file = sys.argv[1]
temp_json = sys.argv[2]
lang_code = sys.argv[3]

with open(audio_file, "rb") as f:
    audio_content = base64.b64encode(f.read()).decode("utf-8")

data = {
    "config": {
        "encoding": "LINEAR16",
        "sampleRateHertz": 16000,
        "languageCode": lang_code,
        "enableAutomaticPunctuation": True
    },
    "audio": {
        "content": audio_content
    }
}

with open(temp_json, "w") as f:
    json.dump(data, f)
PYTHONEOF

# Make the API request using --data-binary to avoid argument list limits
curl -s -X POST "https://speech.googleapis.com/v1/speech:recognize?key=${GOOGLE_STT_API_KEY}" \
    --header "Content-Type: application/json" \
    --data-binary @"$TEMP_JSON" > "$RESPONSE_JSON"

# Check for errors
if grep -q '"error"' "$RESPONSE_JSON"; then
    echo "Error from Google Cloud STT:" >&2
    cat "$RESPONSE_JSON" >&2
    exit 1
fi

# Extract transcript
python3 - "$RESPONSE_JSON" << 'PYTHONEOF'
import sys
import json

response_file = sys.argv[1]

with open(response_file, "r") as f:
    data = json.load(f)

transcript = ""
if "results" in data:
    for result in data["results"]:
        if "alternatives" in result:
            transcript += result["alternatives"][0].get("transcript", "") + " "

print(transcript.strip())
PYTHONEOF

if [ -n "$OUTPUT_FILE" ]; then
    echo "$TRANSCRIPT" > "$OUTPUT_FILE"
else
    echo "$TRANSCRIPT"
fi
