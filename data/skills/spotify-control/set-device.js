#!/usr/bin/env node

const SpotifyWebApi = require('spotify-web-api-node');
const fs = require('fs');
const path = require('path');

// Load token
const tokenPath = path.join(__dirname, 'token.json');
const token = JSON.parse(fs.readFileSync(tokenPath, 'utf8'));

// Load env for client credentials (needed for some operations)
const clientId = process.env.SPOTIFY_CLIENT_ID || "20febcab5aa84d64b38a9018d10ad18f";
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET || "acefba212c934dfebb2b182914e651a5";
const redirectUri = process.env.SPOTIFY_REDIRECT_URI || "https://srv827098.tail6ee9f.ts.net/callback";

// Create spotifyApi with full credentials
const spotifyApi = new SpotifyWebApi({
  clientId,
  clientSecret,
  redirectUri
});
spotifyApi.setAccessToken(token.accessToken);

async function main() {
  try {
    // Get devices
    const devices = await spotifyApi.getMyDevices();
    console.log('🔊 Available devices:');
    devices.body.devices.forEach((device, i) => {
      const active = device.is_active ? ' [ACTIVE]' : '';
      const name = device.name;
      const type = device.type;
      const volume = device.volume_percent;
      const id = device.id;

      console.log(`  ${i + 1}. ${name}${active} (${type}) - Volume: ${volume}%`);
      console.log(`     Device ID: ${id}`);
    });

    // Set device if argument provided
    const deviceId = process.argv[2];
    if (deviceId) {
      console.log(`\n🔧 Setting device to: ${deviceId}`);
      await spotifyApi.transferMyPlayback([deviceId], { play: true });
      console.log('✅ Device set successfully!\n');
    }

  } catch (err) {
    if (err.statusCode === 401) {
      console.error('❌ Token expired - need to refresh');
    } else {
      console.error('❌ Error:', err.message);
    }
  }
}

main();
