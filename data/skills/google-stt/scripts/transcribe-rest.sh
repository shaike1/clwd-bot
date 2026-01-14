#!/bin/bash

# Google Cloud Speech-to-Text Transcription Script (REST API version)
# Usage: ./transcribe-rest.sh <audio_file> [language] [output_file]

set -e

CREDENTIALS_FILE="/home/node/.clawdbot/google-stt-credentials.json"
AUDIO_FILE="$1"
LANG="${2:-en}"
OUTPUT_FILE="${3:-}"

# Validate input
if [ -z "$AUDIO_FILE" ]; then
    echo "Error: Audio file is required"
    echo "Usage: $0 <audio_file> [language] [output_file]"
    exit 1
fi

# Check if credentials file exists
if [ ! -f "$CREDENTIALS_FILE" ]; then
    echo "Error: Credentials file not found: $CREDENTIALS_FILE"
    exit 1
fi

# Get access token
ACCESS_TOKEN=$(python3 << EOF
import json
import subprocess
import time

with open("$CREDENTIALS_FILE") as f:
    creds = json.load(f)

# For now, use a simple approach with the service account
# This is a simplified version - production code should use proper auth
print("TODO: Implement proper OAuth2 token generation")
EOF
)

# Since proper OAuth2 is complex, let's use a workaround
# We'll create a temporary Python script that does the full authentication

PYTHON_SCRIPT="/tmp/stt_transcribe_$(date +%s).py"

cat > "$PYTHON_SCRIPT" << 'PYEOF'
#!/usr/bin/env python3
import json
import base64
import sys
import os
import subprocess

# Read credentials
CREDS_FILE = "/home/node/.clawdbot/google-stt-credentials.json"
AUDIO_FILE = sys.argv[1]
LANG = sys.argv[2]
OUTPUT_FILE = sys.argv[3] if len(sys.argv) > 3 else None

with open(CREDS_FILE) as f:
    creds = json.load(f)

# Get access token using gcloud or oauth2l
try:
    # Try to get token using oauth2l
    result = subprocess.run(
        ['oauth2l', 'fetch', creds['client_email'], '--scope=https://www.googleapis.com/auth/cloud-platform'],
        capture_output=True, text=True, timeout=10
    )
    if result.returncode == 0:
        token = result.stdout.strip()
    else:
        # Fallback to using gcloud
        result = subprocess.run(
            ['gcloud', 'auth', 'print-access-token'],
            capture_output=True, text=True, timeout=10
        )
        if result.returncode == 0:
            token = result.stdout.strip()
        else:
            print("Error: Could not get access token. Please install oauth2l or gcloud CLI.", file=sys.stderr)
            sys.exit(1)
except FileNotFoundError:
    print("Error: oauth2l or gcloud not found. Please install one of them.", file=sys.stderr)
    sys.exit(1)

# Read audio file
with open(AUDIO_FILE, 'rb') as f:
    audio_content = base64.b64encode(f.read()).decode('utf-8')

# Prepare request
url = "https://speech.googleapis.com/v1/speech:recognize"
headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}

data = {
    "config": {
        "encoding": "ENCODING_UNSPECIFIED",
        "languageCode": LANG,
        "enableAutomaticPunctuation": True
    },
    "audio": {
        "content": audio_content
    }
}

# Make request using curl
import subprocess
json_data = json.dumps(data)

result = subprocess.run(
    ['curl', '-s', '-X', 'POST', url,
     '-H', f'Authorization: Bearer {token}',
     '-H', 'Content-Type: application/json',
     '-d', json_data],
    capture_output=True, text=True
)

if result.returncode != 0:
    print(f"Error: {result.stderr}", file=sys.stderr)
    sys.exit(1)

response = json.loads(result.stdout)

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

if not OUTPUT_FILE:
    print(f"\n\n📊 Transcribed {len(transcript)} characters", file=sys.stderr)
PYEOF

chmod +x "$PYTHON_SCRIPT"
python3 "$PYTHON_SCRIPT" "$AUDIO_FILE" "$LANG" "$OUTPUT_FILE"
rm "$PYTHON_SCRIPT"
