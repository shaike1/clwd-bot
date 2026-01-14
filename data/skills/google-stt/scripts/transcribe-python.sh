#!/bin/bash

# Google Cloud Speech-to-Text Transcription Script (Pure Python with JWT)
# Usage: ./transcribe-python.sh <audio_file> [language] [output_file]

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

# Use Python with built-in libraries
python3 << 'PYEOF'
import json
import base64
import time
import hashlib
import sys

# Load credentials
with open("$CREDENTIALS_FILE") as f:
    creds = json.load(f)

AUDIO_FILE = "$AUDIO_FILE"
LANG = "$LANG"
OUTPUT_FILE = "$OUTPUT_FILE" if "$OUTPUT_FILE" else None

# Read audio file
with open(AUDIO_FILE, 'rb') as f:
    audio_content = base64.b64encode(f.read()).decode('utf-8')

# Create JWT token (simplified - for production use google-auth library)
try:
    import jwt
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.serialization import load_pem_private_key
    from cryptography.hazmat.backends import default_backend

    # Load private key
    from cryptography.hazmat.primitives.asymmetric import rsa
    private_key = load_pem_private_key(
        creds['private_key'].encode(),
        password=None,
        backend=default_backend()
    )

    # Create JWT
    now = int(time.time())
    payload = {
        'iss': creds['client_email'],
        'scope': 'https://www.googleapis.com/auth/cloud-platform',
        'aud': creds['token_uri'],
        'iat': now,
        'exp': now + 3600
    }

    token = jwt.encode(payload, private_key, algorithm='RS256')

    # Get access token
    import urllib.request
    import urllib.parse

    data = urllib.parse.urlencode({
        'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        'assertion': token
    }).encode()

    req = urllib.request.Request(
        creds['token_uri'],
        data=data,
        method='POST'
    )

    with urllib.request.urlopen(req) as response:
        token_response = json.loads(response.read().decode())
        access_token = token_response['access_token']

except ImportError as e:
    print(f"Error: Missing required Python libraries: {e}", file=sys.stderr)
    print("Please install: pip install pyjwt cryptography", file=sys.stderr)
    sys.exit(1)
except Exception as e:
    print(f"Error: {e}", file=sys.stderr)
    sys.exit(1)

# Make transcription request
url = "https://speech.googleapis.com/v1/speech:recognize"
headers = {
    "Authorization": f"Bearer {access_token}",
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

req = urllib.request.Request(
    url,
    data=json.dumps(data).encode(),
    headers=headers
)

try:
    with urllib.request.urlopen(req) as response:
        response_data = json.loads(response.read().decode())
except urllib.error.HTTPError as e:
    error_data = json.loads(e.read().decode())
    print(f"Error from API: {error_data.get('error', {})}", file=sys.stderr)
    sys.exit(1)

# Extract transcript
transcript = ""
if 'results' in response_data:
    for result in response_data['results']:
        if 'alternatives' in result and result['alternatives']:
            transcript += result['alternatives'][0]['transcript'] + "\n"

# Output
if OUTPUT_FILE:
    with open(OUTPUT_FILE, 'w') as f:
        f.write(transcript)
    print(f"✅ Transcription saved to: {OUTPUT_FILE}")
else:
    print(transcript, end="")
    if len(transcript) > 0:
        print(f"\n📊 Transcribed {len(transcript)} characters", file=sys.stderr)
PYEOF
