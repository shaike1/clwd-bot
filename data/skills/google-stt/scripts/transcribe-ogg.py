#!/usr/bin/env python3
import sys
import base64
import json
import os
import subprocess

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

# Read credentials
with open("/home/node/.clawdbot/google-stt-credentials.json") as f:
    creds = json.load(f)

# Use gcloud to get access token
token_result = subprocess.run(
    ["gcloud", "auth", "print-access-token"],
    capture_output=True,
    text=True,
    timeout=10
)

if token_result.returncode != 0:
    print("Error: Cannot get access token via gcloud", file=sys.stderr)
    sys.exit(1)

token = token_result.stdout.strip()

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

# Write request to temp file
req_file = f"/tmp/stt_req_{os.getpid()}.json"
with open(req_file, "w") as f:
    json.dump(data, f)

# Call Google Cloud Speech API using curl with @file
result = subprocess.run(
    ["curl", "-s", "-X", "POST", 
     "https://speech.googleapis.com/v1/speech:recognize",
     "-H", f"Authorization: Bearer {token}",
     "-H", "Content-Type: application/json",
     "-d", f"@{req_file}"],
    capture_output=True,
    text=True,
    timeout=30
)

# Clean up temp files
os.remove(req_file)
os.remove(wav_file)

try:
    response = json.loads(result.stdout)

    # Extract transcript
    transcript = ""
    if "results" in response:
        for r in response["results"]:
            if "alternatives" in r and r["alternatives"]:
                transcript += r["alternatives"][0]["transcript"] + " "

    if not transcript and "error" in response:
        print(f"API Error: {response[error]}", file=sys.stderr)
        sys.exit(1)

    print(transcript.strip())
except json.JSONDecodeError:
    print(f"Invalid response: {result.stdout}", file=sys.stderr)
    sys.exit(1)
