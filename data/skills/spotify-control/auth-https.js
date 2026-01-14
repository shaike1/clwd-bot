#!/usr/bin/env node

const SpotifyWebApi = require('spotify-web-api-node');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// Load credentials from environment
const clientId = process.env.SPOTIFY_CLIENT_ID;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error('❌ Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET');
  console.error('Set them in ~/.clawdbot/clawdbot.json or environment');
  process.exit(1);
}

const PORT = 8888;

// Start localtunnel for HTTPS
console.log('🚀 Starting localtunnel for HTTPS...');

const lt = spawn('npx', ['localtunnel', '--port', PORT.toString()], {
  stdio: ['pipe', 'pipe', 'pipe']
});

let tunnelUrl = '';

lt.stdout.on('data', (data) => {
  const output = data.toString();
  console.log(output);
  // Parse the tunnel URL from output
  const match = output.match(/your url is: (https:\/\/[^\s]+)/);
  if (match && !tunnelUrl) {
    tunnelUrl = match[1];
    console.log(`✅ Tunnel URL: ${tunnelUrl}`);
    startAuth(tunnelUrl);
  }
});

lt.stderr.on('data', (data) => {
  console.error(`lt stderr: ${data}`);
});

lt.on('close', (code) => {
  console.log(`localtunnel exited with code ${code}`);
});

function startAuth(redirectUri) {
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

  console.log('\n🔗 Open this URL in your browser:');
  console.log(authorizeURL);
  console.log('\n📡 Callback server listening on http://localhost:' + PORT);
  console.log('🌐 Public URL: ' + redirectUri + '/callback\n');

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
          lt.kill();
          process.exit(0);
        } catch (err) {
          console.error('\n❌ Authorization failed:', err.message);
          res.writeHead(500, { 'Content-Type': 'text/html' });
          res.end('<h1>❌ Authorization Failed</h1>');
          server.close();
          lt.kill();
          process.exit(1);
        }
      } else {
        res.writeHead(400, { 'Content-Type': 'text/html' });
        res.end('<h1>❌ No code found</h1>');
        server.close();
        lt.kill();
        process.exit(1);
      }
    }
  });

  server.listen(PORT, () => {});
}

// Handle exit
process.on('SIGINT', () => {
  lt.kill();
  process.exit(0);
});
