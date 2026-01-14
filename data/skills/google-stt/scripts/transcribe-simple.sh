#!/bin/bash

# Google Cloud Speech-to-Text Transcription Script (Simple REST version)
# Usage: ./transcribe-simple.sh <audio_file> [language] [output_file]

set -e

CREDENTIALS_FILE="/home/node/.clawdbot/google-stt-credentials.json"
AUDIO_FILE="$1"
LANG="${2:-en}"
OUTPUT_FILE="${3:-}"

# Validate input
if [ -z "$AUDIO_FILE" ]; then
    echo "Error: Audio file is required"
    echo "Usage: $0 <audio_file> [language] [output_file]"
    echo ""
    echo "Examples:"
    echo "  $0 voice.wav"
    echo "  $0 voice.wav 'he'"
    echo "  $0 voice.wav 'he' /tmp/transcript.txt"
    exit 1
fi

# Check if audio file exists
if [ ! -f "$AUDIO_FILE" ]; then
    echo "Error: Audio file not found: $AUDIO_FILE"
    exit 1
fi

# Check if credentials file exists
if [ ! -f "$CREDENTIALS_FILE" ]; then
    echo "Error: Credentials file not found: $CREDENTIALS_FILE"
    exit 1
fi

# Use Python for full authentication
python3 << EOF
import json
import base64
import time
import subprocess
import sys

CREDENTIALS_FILE = "$CREDENTIALS_FILE"
AUDIO_FILE = "$AUDIO_FILE"
LANG = "$LANG"
OUTPUT_FILE = "$OUTPUT_FILE" if "$OUTPUT_FILE" else None

# Read credentials
with open(CREDENTIALS_FILE) as f:
    creds = json.load(f)

# Read audio file
with open(AUDIO_FILE, 'rb') as f:
    audio_content = base64.b64encode(f.read()).decode('utf-8')

# Try to use oauth2l to get token
token = None
try:
    result = subprocess.run(
        ['which', 'oauth2l'],
        capture_output=True,
        timeout=2
    )
    if result.returncode == 0:
        # oauth2l is available
        result = subprocess.run(
            ['oauth2l', 'fetch', creds['client_email'], '--scope=https://www.googleapis.com/auth/cloud-platform'],
            capture_output=True,
            text=True,
            timeout=10
        )
        if result.returncode == 0:
            token = result.stdout.strip()
except Exception:
    pass

# If oauth2l not available, try gcloud
if not token:
    try:
        result = subprocess.run(
            ['which', 'gcloud'],
            capture_output=True,
            timeout=2
        )
        if result.returncode == 0:
            result = subprocess.run(
                ['gcloud', 'auth', 'print-access-token'],
                capture_output=True,
                text=True,
                timeout=10
            )
            if result.returncode == 0:
                token = result.stdout.strip()
    except Exception:
        pass

if not token:
    print("Error: Cannot authenticate. Please install oauth2l or gcloud CLI:")
    print("  sudo apt-get install google-cloud-sdk")
    print("  OR")
    print("  go install github.com/google/oauth2l@latest", file=sys.stderr)
    sys.exit(1)

# Make API request
url = "https://speech.googleapis.com/v1/speech:recognize"
headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}

# Auto-detect encoding based on file extension
encoding = "ENCODING_UNSPECIFIED"
file_ext = AUDIO_FILE.lower()
if file_ext.endswith('.mp3'):
    encoding = "MP3"
elif file_ext.endswith('.wav'):
    encoding = "LINEAR16"
elif file_ext.endswith('.flac'):
    encoding = "FLAC"
elif file_ext.endswith('.ogg'):
    encoding = "OGG_OPUS"
elif file_ext.endswith('.webm'):
    encoding = "WEBM_OPUS"

data = {
    "config": {
        "encoding": encoding,
        "languageCode": LANG,
        "enableAutomaticPunctuation": True
    },
    "audio": {
        "content": audio_content
    }
}

result = subprocess.run(
    ['curl', '-s', '-X', 'POST', url,
     '-H', f'Authorization: Bearer {token}',
     '-H', 'Content-Type: application/json',
     '-d', json.dumps(data)],
    capture_output=True,
    text=True,
    timeout=30
)

if result.returncode != 0:
    print(f"Error: {result.stderr}", file=sys.stderr)
    sys.exit(1)

try:
    response = json.loads(result.stdout)
except:
    print(f"Error: Invalid response", file=sys.stderr)
    sys.exit(1)

# Extract transcript
transcript = ""
if 'results' in response:
    for result in response['results']:
        if 'alternatives' in result and result['alternatives']:
            transcript += result['alternatives'][0]['transcript'] + "\n"

elif 'error' in response:
    print(f"Error from API: {response['error']}", file=sys.stderr)
    sys.exit(1)

# Output
if OUTPUT_FILE:
    with open(OUTPUT_FILE, 'w') as f:
        f.write(transcript)
    print(f"✅ Transcription saved to: {OUTPUT_FILE}")
else:
    print(transcript, end="")
    if len(transcript) > 0:
        print(f"\n📊 Transcribed {len(transcript)} characters", file=sys.stderr)
EOF
