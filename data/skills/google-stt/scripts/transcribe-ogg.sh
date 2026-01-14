#!/bin/bash
set -e

INPUT_FILE="$1"
LANG="${2:-he}"

# Create temp WAV file
TEMP_WAV=$(mktemp --suffix=.wav)

# Convert OGG to WAV with proper sample rate (16kHz)
ffmpeg -i "$INPUT_FILE" -ar 16000 -ac 1 -acodec pcm_s16le "$TEMP_WAV" -y 2>/dev/null

# Transcribe the WAV file using the REST API script (which handles file properly)
TRANSCRIPT=$(bash /home/node/clawd/skills/google-stt/scripts/transcribe-rest.sh "$TEMP_WAV" "$LANG" 2>&1)

# Clean up
rm -f "$TEMP_WAV"

# Output transcript
echo "$TRANSCRIPT"
