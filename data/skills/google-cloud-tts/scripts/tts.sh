#!/bin/bash

# Google Cloud Text-to-Speech Script
# Usage: ./tts.sh <text> [output] [voice] [format] [rate] [pitch]

set -e

GOOGLE_TTS_API_KEY="AIzaSyBY_Nw9raB1OiWHN6LaoR93Y0C-hPQp6AM"

TEXT="$1"
OUTPUT="${2:-/tmp/tts_$(date +%s%N).mp3}"
VOICE="${3:-he-IL-Wavenet-A}"
FORMAT="${4:-MP3}"
RATE="${5:-1.0}"
PITCH="${6:-0.0}"

# Validate input
if [ -z "$TEXT" ]; then
    echo "Error: Text is required"
    echo "Usage: $0 <text> [output] [voice] [format] [rate] [pitch]"
    echo ""
    echo "Examples:"
    echo "  $0 'Hello world' '/tmp/hello.mp3'"
    echo "  $0 'שלום עולם' '/tmp/shalom.mp3' 'he-IL-Wavenet-A'"
    echo "  $0 'Hello' '' 'en-US-Wavenet-A' 'MP3' 1.2 0.0"
    exit 1
fi

# URL encode the text
ENCODED_TEXT=$(echo -n "$TEXT" | python3 -c "import sys, urllib.parse; print(urllib.parse.quote(sys.stdin.read()))")

# Build the API request
API_URL="https://texttospeech.googleapis.com/v1/text:synthesize?key=${GOOGLE_TTS_API_KEY}"

# Create JSON payload - build it with Python
JSON_PAYLOAD=$(python3 << PYTHON_EOF
import json

TEXT = """$TEXT"""
VOICE = "$VOICE"
FORMAT = "$FORMAT"
RATE = float("$RATE")
PITCH = float("$PITCH")

# Extract language code from voice name if needed
# For now, we use languageCode which works reliably
if '-' in VOICE:
    # Extract language code (e.g., "he-IL-Wavenet-A" -> "he-IL")
    lang_code = '-'.join(VOICE.split('-')[:2])
    voice_obj = {'languageCode': lang_code}
else:
    voice_obj = {'languageCode': VOICE}

data = {
    'input': {'text': TEXT},
    'voice': voice_obj,
    'audioConfig': {
        'audioEncoding': FORMAT,
        'speakingRate': RATE,
        'pitch': PITCH
    }
}
print(json.dumps(data))
PYTHON_EOF
)

# Make the API request
# Debug: print the JSON being sent
# echo "Sending JSON: $JSON_PAYLOAD" >&2

RESPONSE=$(curl -s -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "$JSON_PAYLOAD")

# Check for errors
if echo "$RESPONSE" | grep -q "error"; then
    echo "❌ Error from Google Cloud TTS:"
    echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"
    exit 1
fi

# Extract audio content and decode from base64
AUDIO_CONTENT=$(echo "$RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin).get('audioContent', ''))" 2>/dev/null)

if [ -z "$AUDIO_CONTENT" ]; then
    echo "❌ No audio content in response"
    exit 1
fi

# Decode and save to file
echo "$AUDIO_CONTENT" | base64 -d > "$OUTPUT"

# Output the file path
echo "$OUTPUT"

# If no specific output file was provided, clean up after 5 seconds
if [ "$2" = "" ]; then
    (sleep 5 && rm -f "$OUTPUT") &

    # Try to play the audio if a player is available
    if command -v mpg123 &> /dev/null; then
        mpg123 -q "$OUTPUT" 2>/dev/null &
        echo "🔊 Speaking: \"$TEXT\""
    elif command -v ffplay &> /dev/null; then
        ffplay -nodisp -autoexit "$OUTPUT" 2>/dev/null &
        echo "🔊 Speaking: \"$TEXT\""
    elif command -v aplay &> /dev/null; then
        aplay "$OUTPUT" 2>/dev/null &
        echo "🔊 Speaking: \"$TEXT\""
    else
        echo "✅ Audio saved to: $OUTPUT"
    fi
else
    echo "✅ Audio saved to: $OUTPUT"
fi
