#!/usr/bin/env node

const Telnyx = require('telnyx');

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
let isUrgent = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--urgent') {
    isUrgent = true;
  } else {
    message += args[i] + ' ';
  }
}

message = message.trim();

if (!message) {
  console.error('❌ No message provided');
  console.error('Usage: node sms.js [--urgent] "message"');
  process.exit(1);
}

// Send SMS
async function sendSMS() {
  try {
    console.log(`📱 Sending SMS to ${toNumber}...`);
    console.log(`📝 Message: ${message}`);
    if (isUrgent) console.log(`🚨 URGENT`);

    const messageData = {
      to: toNumber,
      from: fromNumber,
      text: isUrgent ? `🚨 URGENT: ${message}` : message,
    };

    const sms = await telnyx.messages.create(messageData);

    console.log(`✅ SMS sent! Message ID: ${sms.data.id}`);
    console.log(`📱 Status: ${sms.data.status}`);
    console.log(`💰 Cost: ${sms.data.cost || 'N/A'}`);

    process.exit(0);
  } catch (err) {
    console.error('❌ SMS failed:', err.message);

    // Show helpful error message
    if (err.message.includes('Authentication')) {
      console.error('\n💡 Check your Telnyx API Key');
    } else if (err.message.includes('phone number')) {
      console.error('\n💡 Check that phone numbers are in E.164 format (+CountryCodeNumber)');
    }

    process.exit(1);
  }
}

sendSMS();
