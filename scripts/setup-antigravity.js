#!/usr/bin/env node
/**
 * Manual Antigravity OAuth helper
 * Run this on your host machine (not in Docker)
 */

import readline from 'readline';
import { https } from 'https';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function query(prompt) {
  return new Promise(resolve => rl.question(prompt, resolve));
}

// OAuth configuration
const CLIENT_ID = '77185425430.apps.googleusercontent.com';
const REDIRECT_URI = 'http://localhost:8080/callback';
const SCOPE = 'openid email https://www.googleapis.com/auth/cloud-code-alignments';
const AUTH_URL = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}response_type=code&scope=${encodeURIComponent(SCOPE)}&access_type=offline&prompt=consent`;

console.log('='.repeat(60));
console.log('Antigravity OAuth Setup for Clawdbot');
console.log('='.repeat(60));
console.log('');
console.log('This will help you authenticate with Google Antigravity');
console.log('to use Claude Opus 4.5 and other premium models.');
console.log('');

async function main() {
  console.log('Step 1: Open this URL in your browser:');
  console.log('');
  console.log(AUTH_URL);
  console.log('');
  console.log('Press Enter once you\'ve authorized and been redirected...');
  await query('');

  console.log('');
  console.log('Step 2: Copy the authorization code from the URL');
  console.log('The URL should look like: http://localhost:8080/callback?code=XXXXX');
  console.log('');

  const authCode = await query('Paste the authorization code here: ');

  console.log('');
  console.log('Step 3: Exchanging code for tokens...');

  // Exchange code for tokens
  const tokenParams = new URLSearchParams({
    code: authCode,
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    grant_type: 'authorization_code'
  });

  const tokenResponse = await new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'oauth2.googleapis.com',
      path: '/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(tokenParams.toString());
    req.end();
  });

  const tokens = await tokenResponse;

  if (tokens.error) {
    console.error('Error getting tokens:', tokens.error_description);
    process.exit(1);
  }

  console.log('✓ Got access token!');
  console.log('');
  console.log('Step 4: Getting Antigravity project ID...');

  // Get project ID
  const projectResponse = await new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'ide-codex.clients6.google.com',
      path: '/v1/projects?lookupKey=prod',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${tokens.access_token}`
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.end();
  });

  const projectData = await projectResponse;

  if (!projectData.projectId) {
    console.error('Could not get project ID. Make sure your Google account has Antigravity access.');
    process.exit(1);
  }

  console.log('✓ Project ID:', projectData.projectId);
  console.log('');
  console.log('Step 5: Saving credentials...');
  console.log('');
  console.log('Copy this JSON and save it to: /home/node/.clawdbot/oauth-credentials.json');
  console.log('(Inside the Docker container at: /root/clawdbot/config/oauth-credentials.json)');
  console.log('');

  const credentials = {
    provider: 'google-antigravity',
    email: 'user@gmail.com', // Update with your email
    projectId: projectData.projectId,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiryDate: new Date(Date.now() + tokens.expires_in * 1000).toISOString()
  };

  console.log(JSON.stringify(credentials, null, 2));
  console.log('');
  console.log('='.repeat(60));
  console.log('Setup complete! Now run these commands in the Docker container:');
  console.log('');
  console.log('  mkdir -p /home/node/.clawdbot');
  console.log('  # Paste the JSON above into: /home/node/.clawdbot/oauth-credentials.json');
  console.log('  docker restart clawdbot');
  console.log('');
  console.log('Then update the config to use: google-antigravity/claude-opus-4-5');
  console.log('='.repeat(60));

  rl.close();
}

main().catch(err => {
  console.error('Error:', err);
  rl.close();
  process.exit(1);
});
