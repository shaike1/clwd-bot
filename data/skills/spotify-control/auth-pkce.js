#!/usr/bin/env node

const SpotifyWebApi = require('spotify-web-api-node');
const readline = require('readline');

const clientId = process.env.SPOTIFY_CLIENT_ID;

if (!clientId) {
  console.error('❌ Missing SPOTIFY_CLIENT_ID');
  process.exit(1);
}

const spotifyApi = new SpotifyWebApi({
  clientId: clientId
});

// Create PKCE verifier and challenge
const verifier = spotifyApi.createAuthorizeURL;
const generateRandomString = (length) => {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const values = new Uint8Array(length);
  window.crypto.getRandomValues(values);
  return values.reduce((acc, x) => acc + possible[x % possible.length], "");
};

const sha256 = async (plain) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return window.crypto.subtle.digest('SHA-256', data);
};

const base64urlencode = (a) => {
  let str = "";
  const bytes = new Uint8Array(a);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

const generatePKCE = async () => {
  const verifier = generateRandomString(64);
  const hashed = await sha256(verifier);
  const challenge = base64urlencode(hashed);
  return { verifier, challenge };
};

const main = async () => {
  try {
    const { verifier, challenge } = await generatePKCE();

    const scopes = [
      'user-read-playback-state',
      'user-modify-playback-state',
      'user-read-currently-playing',
      'user-read-playback-position',
      'streaming',
      'user-read-email',
      'user-read-private'
    ];

    const authUrl = `https://accounts.spotify.com/authorize?client_id=${clientId}&response_type=code&redirect_uri=http://localhost:8888/callback&scope=${encodeURIComponent(scopes.join(' '))}&code_challenge=${challenge}&code_challenge_method=S256`;

    console.log('\n🔗 Step 1: Open this URL in your browser:');
    console.log(authUrl);
    console.log('\n📝 Step 2: After authorizing, you will be redirected to a URL that looks like:');
    console.log('http://localhost:8888/callback?code=...');
    console.log('\n📋 Step 3: Copy the "code" parameter from the URL and paste it below:');
    console.log('(Just the code value, without "code=")\n');

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    rl.question('Enter the authorization code: ', async (code) => {
      try {
        const data = await spotifyApi.authorizationCodeGrant(code);
        const accessToken = data.body['access_token'];
        const refreshToken = data.body['refresh_token'];
        const expiresIn = data.body['expires_in'];

        const token = {
          accessToken,
          refreshToken,
          expiresAt: Date.now() + expiresIn * 1000
        };

        const fs = require('fs');
        const path = require('path');
        const tokenPath = path.join(__dirname, 'token.json');
        fs.writeFileSync(tokenPath, JSON.stringify(token, null, 2));

        console.log('\n✅ Authorization successful!');
        console.log('✅ Tokens saved to token.json');
        console.log(`✅ Access token expires in ${expiresIn}s\n`);

        rl.close();
        process.exit(0);
      } catch (err) {
        console.error('\n❌ Failed to exchange code for tokens:', err.message);
        console.log('Make sure you copied the code correctly.\n');
        rl.close();
        process.exit(1);
      }
    });

  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
};

main();
