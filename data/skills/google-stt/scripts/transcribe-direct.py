#!/usr/bin/env python3
import sys
import base64
import json
import os
import subprocess
import jwt
import time
import requests

INPUT_FILE = sys.argv[1] if len(sys.argv) > 1 else None
LANG = sys.argv[2] if len(sys.argv) > 2 else "he"

if not INPUT_FILE:
    print("Error: Input file required", file=sys.stderr)
    sys.exit(1)

# Convert to WAV using ffmpeg
wav_file = f"/tmp/stt_{os.path.basename(INPUT_FILE)}.wav"
result = subprocess.run(
    ["ffmpeg", "-i", INPUT_FILE, "-ar", "16000", "-ac", "1", "-acodec", "pcm_s16le", wav_file, "-y"],
    capture_output=True,
    timeout=30
)

if result.returncode != 0:
    print(f"FFmpeg error: {result.stderr.decode()}", file=sys.stderr)
    sys.exit(1)

# Read audio file
with open(wav_file, "rb") as f:
    audio_content = base64.b64encode(f.read()).decode("utf-8")

# Read service account credentials
with open("/home/node/.clawdbot/google-stt-credentials.json") as f:
    creds = json.load(f)

# Generate JWT for Google Cloud
iat = int(time.time())
exp = iat + 3600

payload = {
    "iss": creds["client_email"],
    "scope": "https://www.googleapis.com/auth/cloud-platform",
    "aud": "https://oauth2.googleapis.com/token",
    "iat": iat,
    "exp": exp
}

header = {"alg": "RS256", "typ": "JWT"}
token = jwt.encode(header, payload, creds["private_key"])

# Exchange JWT for access token
token_response = requests.post(
    "https://oauth2.googleapis.com/token",
    data={
        "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
        "assertion": token
    }
)

if token_response.status_code != 200:
    print(f"Error getting token: {token_response.text}", file=sys.stderr)
    sys.exit(1)

access_token = token_response.json()["access_token"]

# Prepare request data
data = {
    "config": {
        "encoding": "LINEAR16",
        "languageCode": LANG,
        "sampleRateHertz": 16000,
        "enableAutomaticPunctuation": True
    },
    "audio": {
        "content": audio_content
    }
}

# Call Google Cloud Speech API
response = requests.post(
    "https://speech.googleapis.com/v1/speech:recognize",
    headers={
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    },
    json=data,
    timeout=30
)

# Clean up temp file
os.remove(wav_file)

if response.status_code != 200:
    print(f"API Error: {response.text}", file=sys.stderr)
    sys.exit(1)

result = response.json()

# Extract transcript
transcript = ""
if "results" in result:
    for r in result["results"]:
        if "alternatives" in r and r["alternatives"]:
            transcript += r["alternatives"][0]["transcript"] + " "

print(transcript.strip())
