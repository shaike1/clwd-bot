# Google Cloud Speech-to-Text Setup Guide

## ✅ Step 1: Credentials Saved

Your Service Account JSON has been saved to:
`/home/node/.clawdbot/google-stt-credentials.json`

## 🚦 Step 2: Install Authentication Tool

Google Cloud STT requires authentication. Choose one of these options:

### Option A: Install oauth2l (Recommended)

```bash
# Download oauth2l binary
curl -sLo /usr/local/bin/oauth2l https://github.com/google/oauth2l/releases/download/v1.5.0/oauth2l_linux_amd64
chmod +x /usr/local/bin/oauth2l

# Test it
oauth2l version
```

### Option B: Install Google Cloud SDK

```bash
# Add Google Cloud repository
echo "deb [signed-by=/usr/share/keyrings/cloud.google.gpg] https://packages.cloud.google.com/apt cloud-sdk main" | \
  sudo tee -a /etc/apt/sources.list.d/google-cloud-sdk.list

# Add apt key
curl https://packages.cloud.google.com/apt/doc/apt-key.gpg | sudo apt-key --keyring /usr/share/keyrings/cloud.google.gpg add -

# Install gcloud
sudo apt-get update && sudo apt-get install -y google-cloud-sdk

# Test it
gcloud version
```

### Option C: Install Python Libraries (for script version)

```bash
# Install pip first (if not available)
curl -sS https://bootstrap.pypa.io/get-pip.py | python3

# Install required libraries
pip install pyjwt cryptography requests

# Or use apt packages
sudo apt-get install -y python3-pyjwt python3-cryptography python3-requests
```

## 🧪 Step 3: Test

After installing one of the options above, test the transcription:

```bash
# Create a test audio file (or use your own)
bash /home/node/clawd/skills/google-cloud-tts/scripts/tts.sh "Hello, this is a test" "/tmp/test.wav" "en-US-Wavenet-A"

# Transcribe it
bash /home/node/clawd/skills/google-stt/scripts/transcribe-simple.sh "/tmp/test.wav" "en"

# Or try Hebrew
bash /home/node/clawd/skills/google-stt/scripts/transcribe-simple.sh "/path/to/hebrew-audio.wav" "he"
```

## 🔧 Troubleshooting

### "Cannot authenticate"
- Make sure oauth2l or gcloud is installed
- Check that the credentials file is at the right path

### "Permission denied"
- Fix credentials file permissions:
  ```bash
  chmod 600 /home/node/.clawdbot/google-stt-credentials.json
  ```

### "Error from API"
- Check that Speech-to-Text API is enabled in your Google Cloud project
- Verify the service account has the correct permissions

## 📝 Notes

- Credentials file: `/home/node/.clawdbot/google-stt-credentials.json`
- Service account: `clawdbot-tts@homeassistant-66028.iam.gserviceaccount.com`
- Project: `homeassistant-66028`

## 🔄 Alternative: OpenAI Whisper API

If Google Cloud STT is too complex, consider using OpenAI Whisper API:

1. Get API key from https://platform.openai.com/api-keys
2. Add to `/home/node/.clawdbot/clawdbot.json`:
   ```json
   {
     "skills": {
       "openai-whisper-api": {
         "apiKey": "sk-..."
       }
     }
   }
   ```
3. Use the skill:
   ```bash
   bash /home/node/clawd/skills/openai-whisper-api/scripts/transcribe.sh /path/to/audio.m4a
   ```

OpenAI Whisper has excellent Hebrew support and is simpler to configure!
