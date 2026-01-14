#!/bin/bash

# Google TTS Speech Generator
# Usage: ./speak.sh "text" [lang] [output_file]

set -e

TEXT="$1"
LANG="${2:-en}"
OUTPUT_FILE="${3:-/tmp/tts_$(date +%s%N).mp3}"

# Convert common language codes
if [ "$LANG" = "he" ]; then
    LANG="iw"  # Hebrew uses iw (old ISO code) in gTTS
fi

# Validate input
if [ -z "$TEXT" ]; then
    echo "Error: Text is required"
    echo "Usage: $0 \"text\" [lang] [output_file]"
    echo "Example: $0 \"Hello world\" \"en\" \"/tmp/output.mp3\""
    exit 1
fi

# Check if gTTS is installed
if ! python3 -c "import gtts" 2>/dev/null; then
    echo "Error: gTTS is not installed. Run: pip3 install gTTS"
    exit 1
fi

# Generate speech using Python
python3 - << EOF
from gtts import gTTS
import sys

text = """$TEXT"""
lang = "$LANG"
output_file = "$OUTPUT_FILE"

try:
    tts = gTTS(text=text, lang=lang)
    tts.save(output_file)
    print(output_file)
except Exception as e:
    print(f"Error: {e}", file=sys.stderr)
    sys.exit(1)
EOF

# If no output file specified, play the audio
if [ "$3" = "" ]; then
    # Try different players
    if command -v mpg123 &> /dev/null; then
        mpg123 -q "$OUTPUT_FILE" 2>/dev/null &
    elif command -v ffplay &> /dev/null; then
        ffplay -nodisp -autoexit "$OUTPUT_FILE" 2>/dev/null &
    elif command -v cvlc &> /dev/null; then
        cvlc --play-and-exit "$OUTPUT_FILE" 2>/dev/null &
    elif command -v aplay &> /dev/null; then
        aplay "$OUTPUT_FILE" 2>/dev/null &
    else
        # No player found, just output the file path
        echo "No audio player found. Audio saved to: $OUTPUT_FILE"
        echo "$OUTPUT_FILE"
        exit 0
    fi

    # Clean up the temp file after a delay
    (sleep 5 && rm -f "$OUTPUT_FILE") &

    echo "✅ Speaking: \"$TEXT\" ($LANG)"
else
    echo "✅ Audio saved to: $OUTPUT_FILE"
fi
