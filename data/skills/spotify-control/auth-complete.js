#!/usr/bin/env node

const SpotifyWebApi = require('spotify-web-api-node');
const fs = require('fs');
const path = require('path');

const clientId = process.env.SPOTIFY_CLIENT_ID;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
const redirectUri = process.env.SPOTIFY_REDIRECT_URI;
const code = process.argv[2];

if (!clientId || !clientSecret) {
  console.error('❌ Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET');
  process.exit(1);
}

if (!code) {
  console.error('❌ Missing authorization code');
  console.error('Usage: node auth-complete.js <code>');
  process.exit(1);
}

const spotifyApi = new SpotifyWebApi({
  clientId,
  clientSecret,
  redirectUri
});

async function main() {
  try {
    console.log('🔄 Exchanging code for tokens...');

    const data = await spotifyApi.authorizationCodeGrant(code);

    const accessToken = data.body['access_token'];
    const refreshToken = data.body['refresh_token'];
    const expiresIn = data.body['expires_in'];

    const token = {
      accessToken,
      refreshToken,
      expiresAt: Date.now() + expiresIn * 1000
    };

    const tokenPath = path.join(__dirname, 'token.json');
    fs.writeFileSync(tokenPath, JSON.stringify(token, null, 2));

    console.log('✅ Authorization successful!');
    console.log('✅ Tokens saved to: ' + tokenPath);
    console.log(`✅ Access token expires in ${expiresIn} seconds`);
    console.log('\n🎵 You can now use: node spotify.js [command]\n');

    // Test the connection
    try {
      spotifyApi.setAccessToken(accessToken);
      const user = await spotifyApi.getMe();
      console.log(`👤 Connected as: ${user.body.display_name || user.body.id}\n`);
    } catch (err) {
      console.log('⚠️  Could not fetch user info, but tokens are saved.\n');
    }

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Failed to exchange code for tokens:');
    console.error(err.message);
    process.exit(1);
  }
}

main();
