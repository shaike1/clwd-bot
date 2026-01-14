#!/usr/bin/env python3
import sys
import base64
import json
import os
import subprocess
from google.cloud import speech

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
    audio_content = f.read()

# Create speech client
client = speech.SpeechClient.from_service_account_json("/home/node/.clawdbot/google-stt-credentials.json")

# Configure recognition
audio = speech.RecognitionAudio(content=audio_content)
config = speech.RecognitionConfig(
    encoding=speech.RecognitionConfig.AudioEncoding.LINEAR16,
    sample_rate_hertz=16000,
    language_code=LANG,
    enable_automatic_punctuation=True
)

# Recognize
response = client.recognize(config=config, audio=audio)

# Extract transcript
transcript = ""
for result in response.results:
    transcript += result.alternatives[0].transcript + " "

# Clean up
os.remove(wav_file)

print(transcript.strip())
