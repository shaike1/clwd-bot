#!/usr/bin/env node

const SpotifyWebApi = require('spotify-web-api-node');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Load credentials from environment
const clientId = process.env.SPOTIFY_CLIENT_ID;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
const redirectUri = process.env.SPOTIFY_REDIRECT_URI || 'http://localhost:8888/callback';

if (!clientId || !clientSecret) {
  console.error('❌ Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET');
  console.error('Set them in ~/.clawdbot/clawdbot.json or environment');
  process.exit(1);
}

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

// Create authorization URL
const authorizeURL = spotifyApi.createAuthorizeURL(scopes, 'some-state');

console.log('🔗 Open this URL in your browser:');
console.log(authorizeURL);
console.log('\nWaiting for authorization callback...');

// Start a simple HTTP server to handle the callback
const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/callback')) {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const code = url.searchParams.get('code');

    if (code) {
      try {
        const data = await spotifyApi.authorizationCodeGrant(code);
        const accessToken = data.body['access_token'];
        const refreshToken = data.body['refresh_token'];
        const expiresIn = data.body['expires_in'];

        // Save tokens
        const token = {
          accessToken,
          refreshToken,
          expiresAt: Date.now() + expiresIn * 1000
        };

        const tokenPath = path.join(__dirname, 'token.json');
        fs.writeFileSync(tokenPath, JSON.stringify(token, null, 2));

        console.log('\n✅ Authorization successful!');
        console.log('✅ Tokens saved to token.json');
        console.log(`✅ Access token expires in ${expiresIn}s`);

        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <h1>✅ Authorization Successful!</h1>
          <p>You can close this window and return to the terminal.</p>
        `);

        server.close();
        process.exit(0);
      } catch (err) {
        console.error('\n❌ Authorization failed:', err.message);
        res.writeHead(500, { 'Content-Type': 'text/html' });
        res.end('<h1>❌ Authorization Failed</h1>');
        server.close();
        process.exit(1);
      }
    } else {
      res.writeHead(400, { 'Content-Type': 'text/html' });
      res.end('<h1>❌ No code found</h1>');
      server.close();
      process.exit(1);
    }
  }
});

server.listen(8888, () => {
  console.log('📡 Callback server listening on http://localhost:8888');
});
