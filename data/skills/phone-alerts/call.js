#!/usr/bin/env node

const Telnyx = require('telnyx');
const fs = require('fs');
const path = require('path');

// Configuration
const apiKey = process.env.CALLME_TELNYX_API_KEY;
const fromNumber = process.env.CALLME_TELNYX_PHONE_NUMBER;
const toNumber = process.env.CALLME_USER_PHONE_NUMBER;

if (!apiKey || !fromNumber || !toNumber) {
  console.error('❌ Missing Telnyx credentials');
  console.error('Set CALLME_TELNYX_API_KEY, CALLME_TELNYX_PHONE_NUMBER, CALLME_USER_PHONE_NUMBER');
  process.exit(1);
}

const telnyx = Telnyx(apiKey);

// Parse arguments
const args = process.argv.slice(2);
let message = '';
let isEmergency = false;
let needsConfirm = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--emergency') {
    isEmergency = true;
  } else if (args[i] === '--confirm') {
    needsConfirm = true;
  } else {
    message += args[i] + ' ';
  }
}

message = message.trim();

if (!message) {
  console.error('❌ No message provided');
  console.error('Usage: node call.js [--emergency] [--confirm] "message"');
  process.exit(1);
}

// Generate TTS using Google Cloud TTS
async function generateTTS(text) {
  const tmpDir = path.join(__dirname, 'tmp');
  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
  }

  const outputFile = path.join(tmpDir, `call_${Date.now()}.mp3`);

  // Check if google-tts is available, else use fallback
  const googleTts = path.join('/home/node/clawd/skills/google-cloud-tts/tts.js');

  if (fs.existsSync(googleTts)) {
    // Use google-cloud-tts skill
    const { execSync } = require('child_process');
    try {
      execSync(`node "${googleTts}" "${text}" "${outputFile}"`, { stdio: 'pipe' });
      console.log('✅ TTS generated using Google Cloud TTS');
      return outputFile;
    } catch (err) {
      console.error('⚠️  Google Cloud TTS failed, using fallback');
    }
  }

  // Fallback: Create simple text without TTS
  return null;
}

// Make the call
async function makeCall(ttsFile) {
  try {
    console.log(`📞 Calling ${toNumber}...`);
    console.log(`📝 Message: ${message}`);
    if (isEmergency) console.log(`🚨 EMERGENCY MODE`);
    if (needsConfirm) console.log(`🔔 Waiting for confirmation`);

    const callOptions = {
      to: toNumber,
      from: fromNumber,
      timeout: isEmergency ? 300 : 30, // 5 minutes for emergency, 30 seconds normal
      machine_detection: 'detect_message_end',
    };

    // If we have TTS file, use playback
    if (ttsFile && fs.existsSync(ttsFile)) {
      // For TTS, we'd need to host the audio file
      // For simplicity, we'll use Telnyx text-to-speech or fallback to reading text
      callOptions.text = message;
      callOptions.voice = 'female';
    } else {
      // Use Telnyx text-to-speech
      callOptions.text = message;
      callOptions.voice = 'female';
    }

    // Note: This is a simplified implementation
    // For full implementation with audio playback, you'd need to:
    // 1. Host the MP3 file (e.g., via Tailscale Funnel)
    // 2. Use Telnyx XML (TwiML) to play the audio

    console.log('📡 Initiating call via Telnyx...');
    const call = await telnyx.calls.create(callOptions);

    console.log(`✅ Call initiated! Call ID: ${call.data.id}`);
    console.log(`📞 Status: ${call.data.status}`);

    // For a real implementation with audio playback:
    console.log(`\n💡 Note: For full TTS playback, the audio file needs to be hosted.`);
    console.log(`   Current implementation uses Telnyx text-to-speech (basic).`);

  } catch (err) {
    console.error('❌ Call failed:', err.message);
    process.exit(1);
  }
}

// Main
async function main() {
  try {
    const ttsFile = await generateTTS(message);
    await makeCall(ttsFile);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

main();
