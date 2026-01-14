#!/usr/bin/env node

const SpotifyWebApi = require('spotify-web-api-node');
const http = require('http');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const clientId = process.env.SPOTIFY_CLIENT_ID;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error('❌ Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET');
  console.error('Set them:');
  console.error('export SPOTIFY_CLIENT_ID="20febcab5aa84d64b38a9018d10ad18f"');
  console.error('export SPOTIFY_CLIENT_SECRET="acefba212c934dfebb2b182914e651a5"');
  process.exit(1);
}

const redirectUri = process.env.SPOTIFY_REDIRECT_URI || 'http://localhost:8888/callback';

const spotifyApi = new SpotifyWebApi({
  clientId,
  clientSecret,
  redirectUri
});

const scopes = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'user-read-playback-position',
  'user-read-email',
  'user-read-private',
  'streaming'
];

const authUrl = spotifyApi.createAuthorizeURL(scopes, 'some-state');

console.log('\n🎵 Spotify Authentication\n');
console.log('📋 Follow these steps:');
console.log('\n1️⃣  Open this URL in your browser:');
console.log(authUrl);
console.log('\n2️⃣  Log in to Spotify and authorize the app');
console.log('\n3️⃣  After authorizing, you will be redirected to a URL starting with:');
console.log('   http://localhost:8888/callback?code=...\n');
console.log('4️⃣  Copy the code parameter (the long string after "code=")\n');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Paste the code here: ', async (code) => {
  code = code.trim();

  if (!code) {
    console.error('❌ No code provided. Please copy the code from the redirect URL.');
    rl.close();
    process.exit(1);
  }

  try {
    console.log('\n🔄 Exchanging code for tokens...');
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
    console.log(`✅ Access token expires in ${expiresIn} seconds\n`);
    console.log('You can now use: node spotify.js [command]\n');

    rl.close();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Failed to exchange code for tokens:');
    console.error(err.message);
    console.error('\nMake sure:');
    console.error('  - You copied the full code correctly');
    console.error('  - The code hasn\'t expired (codes are valid for ~1 hour)');
    rl.close();
    process.exit(1);
  }
});
