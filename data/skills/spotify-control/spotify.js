#!/usr/bin/env node

const SpotifyWebApi = require('spotify-web-api-node');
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

// Token file path
const tokenPath = path.join(__dirname, 'token.json');

// Load token if exists
function loadToken() {
  if (fs.existsSync(tokenPath)) {
    const token = JSON.parse(fs.readFileSync(tokenPath, 'utf8'));
    spotifyApi.setAccessToken(token.accessToken);
    spotifyApi.setRefreshToken(token.refreshToken);
    return token;
  }
  return null;
}

// Save token
function saveToken(token) {
  fs.writeFileSync(tokenPath, JSON.stringify(token, null, 2));
}

// Refresh access token
async function refreshToken() {
  try {
    const data = await spotifyApi.refreshAccessToken();
    spotifyApi.setAccessToken(data.body['access_token']);
    if (data.body['refresh_token']) {
      spotifyApi.setRefreshToken(data.body['refresh_token']);
    }
    saveToken({
      accessToken: spotifyApi.getAccessToken(),
      refreshToken: spotifyApi.getRefreshToken(),
      expiresAt: Date.now() + data.body['expires_in'] * 1000
    });
    console.log('✅ Token refreshed');
  } catch (err) {
    console.error('❌ Failed to refresh token:', err.message);
    throw err;
  }
}

// Initialize token
async function initToken() {
  const token = loadToken();
  if (token) {
    spotifyApi.setAccessToken(token.accessToken);
    spotifyApi.setRefreshToken(token.refreshToken);
    // Check if expired
    if (Date.now() > token.expiresAt) {
      await refreshToken();
    }
  }
}

// Commands
async function play() {
  try {
    await spotifyApi.play();
    console.log('▶️ Playing');
  } catch (err) {
    if (err.statusCode === 401) await refreshToken();
    await spotifyApi.play();
    console.log('▶️ Playing');
  }
}

async function pause() {
  try {
    await spotifyApi.pause();
    console.log('⏸️ Paused');
  } catch (err) {
    if (err.statusCode === 401) await refreshToken();
    await spotifyApi.pause();
    console.log('⏸️ Paused');
  }
}

async function toggle() {
  try {
    const state = await spotifyApi.getMyCurrentPlaybackState();
    if (state.body && state.body.is_playing) {
      await pause();
    } else {
      await play();
    }
  } catch (err) {
    if (err.statusCode === 401) await refreshToken();
    await play();
  }
}

async function next() {
  try {
    await spotifyApi.skipToNext();
    console.log('⏭️ Next track');
  } catch (err) {
    if (err.statusCode === 401) await refreshToken();
    await spotifyApi.skipToNext();
    console.log('⏭️ Next track');
  }
}

async function prev() {
  try {
    await spotifyApi.skipToPrevious();
    console.log('⏮️ Previous track');
  } catch (err) {
    if (err.statusCode === 401) await refreshToken();
    await spotifyApi.skipToPrevious();
    console.log('⏮️ Previous track');
  }
}

async function seek(positionMs) {
  try {
    await spotifyApi.seek(positionMs);
    console.log(`⏱️ Seeking to ${Math.floor(positionMs/1000)}s`);
  } catch (err) {
    console.error('❌ Seek failed:', err.message);
  }
}

async function volume(level) {
  try {
    const vol = parseInt(level);
    if (isNaN(vol)) {
      // Get current volume
      const state = await spotifyApi.getMyCurrentPlaybackState();
      if (state.body && state.body.device) {
        console.log(`🔊 Volume: ${state.body.device.volume_percent}%`);
      }
      return;
    }
    if (vol < 0 || vol > 100) {
      console.error('❌ Volume must be 0-100');
      return;
    }
    await spotifyApi.setVolume(vol);
    console.log(`🔊 Volume set to ${vol}%`);
  } catch (err) {
    if (err.statusCode === 401) await refreshToken();
    await spotifyApi.setVolume(parseInt(level));
    console.log(`🔊 Volume set to ${level}%`);
  }
}

async function shuffle(state) {
  try {
    const enabled = state === 'on' || state === 'true' || state === '1';
    await spotifyApi.setShuffle(enabled);
    console.log(`🔀 Shuffle ${enabled ? 'enabled' : 'disabled'}`);
  } catch (err) {
    console.error('❌ Failed to set shuffle:', err.message);
  }
}

async function search(query) {
  try {
    const result = await spotifyApi.searchTracks(query, { limit: 10 });
    if (result.body.tracks.items.length === 0) {
      console.log('❌ No results found');
      return;
    }
    console.log(`🎵 Search results for "${query}":`);
    result.body.tracks.items.forEach((track, i) => {
      console.log(`  ${i + 1}. ${track.artists[0].name} - ${track.name}`);
    });
  } catch (err) {
    console.error('❌ Search failed:', err.message);
  }
}

async function playTrack(query) {
  try {
    const result = await spotifyApi.searchTracks(query, { limit: 1 });
    if (result.body.tracks.items.length === 0) {
      console.log('❌ No results found');
      return;
    }
    const track = result.body.tracks.items[0];
    const uri = track.uri;
    await spotifyApi.play({ uris: [uri] });
    console.log(`▶️ Playing: ${track.artists[0].name} - ${track.name}`);
  } catch (err) {
    console.error('❌ Play failed:', err.message);
  }
}

async function playPlaylist(query) {
  try {
    const result = await spotifyApi.searchPlaylists(query, { limit: 1 });
    if (result.body.playlists.items.length === 0) {
      console.log('❌ No playlists found');
      return;
    }
    const playlist = result.body.playlists.items[0];
    const uri = playlist.uri;
    await spotifyApi.play({ context_uri: uri });
    console.log(`▶️ Playing playlist: ${playlist.name}`);
  } catch (err) {
    console.error('❌ Play failed:', err.message);
  }
}

async function status() {
  try {
    const state = await spotifyApi.getMyCurrentPlaybackState();
    if (!state.body) {
      console.log('❌ No active playback');
      return;
    }
    const track = state.body.item;
    const device = state.body.device;
    console.log('🎵 Current Status:');
    console.log(`  Track: ${track.artists[0].name} - ${track.name}`);
    console.log(`  Album: ${track.album.name}`);
    console.log(`  State: ${state.body.is_playing ? 'Playing' : 'Paused'}`);
    console.log(`  Progress: ${Math.floor(state.body.progress_ms / 1000)}s / ${Math.floor(track.duration_ms / 1000)}s`);
    console.log(`  Device: ${device.name} (${device.type})`);
    console.log(`  Volume: ${device.volume_percent}%`);
    console.log(`  Shuffle: ${state.body.shuffle_state ? 'On' : 'Off'}`);
  } catch (err) {
    console.error('❌ Failed to get status:', err.message);
  }
}

async function devices() {
  try {
    const result = await spotifyApi.getMyDevices();
    if (result.body.devices.length === 0) {
      console.log('❌ No devices found');
      return;
    }
    console.log('🔊 Available devices:');
    result.body.devices.forEach((device, i) => {
      const active = device.is_active ? ' [ACTIVE]' : '';
      console.log(`  ${i + 1}. ${device.name}${active} (${device.type}) - ${device.volume_percent}%`);
    });
  } catch (err) {
    console.error('❌ Failed to get devices:', err.message);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command) {
    console.log('Spotify Control - Usage:');
    console.log('  play              Start playback');
    console.log('  pause             Pause playback');
    console.log('  toggle            Toggle play/pause');
    console.log('  next              Next track');
    console.log('  prev              Previous track');
    console.log('  seek <ms>         Seek to position (ms)');
    console.log('  volume [0-100]     Set or get volume');
    console.log('  shuffle <on|off>  Toggle shuffle');
    console.log('  search <query>    Search tracks');
    console.log('  play-track <q>    Play first search result');
    console.log('  play-playlist <q> Play first playlist result');
    console.log('  status            Show current status');
    console.log('  devices           List available devices');
    process.exit(0);
  }

  await initToken();

  switch (command) {
    case 'play': await play(); break;
    case 'pause': await pause(); break;
    case 'toggle': await toggle(); break;
    case 'next': await next(); break;
    case 'prev': await prev(); break;
    case 'seek': await seek(parseInt(args[1])); break;
    case 'volume': await volume(args[1]); break;
    case 'shuffle': await shuffle(args[1]); break;
    case 'search': await search(args.slice(1).join(' ')); break;
    case 'play-track': await playTrack(args.slice(1).join(' ')); break;
    case 'play-playlist': await playPlaylist(args.slice(1).join(' ')); break;
    case 'status': await status(); break;
    case 'devices': await devices(); break;
    default:
      console.error(`❌ Unknown command: ${command}`);
      process.exit(1);
  }
}

main().catch(console.error);
