---
name: spotify-control
description: Control Spotify playback via Web API - play, pause, search, skip, volume control.
homepage: https://developer.spotify.com/dashboard
metadata: {"clawdbot":{"emoji":"🎵","requires":{"bins":["node","npm"]},"install":[{"id":"npm","kind":"npm","package":"spotify-web-api-node","bins":["node spotify.js"],"label":"Install Spotify Web API client"}]}}
---

# Spotify Control Skill

Control Spotify playback directly via Spotify Web API.

## Setup

1. Get Spotify credentials:
   - Go to https://developer.spotify.com/dashboard
   - Create an app (or use existing one)
   - Set Redirect URI to: `http://localhost:8888/callback`
   - Get Client ID and Client Secret

2. Set environment variables in ~/.clawdbot/clawdbot.json:
   - `SPOTIFY_CLIENT_ID`: Your Spotify Client ID
   - `SPOTIFY_CLIENT_SECRET`: Your Spotify Client Secret
   - `SPOTIFY_REDIRECT_URI`: http://localhost:8888/callback

3. Initial authentication (one-time):
   ```bash
   cd /home/node/clawd/skills/spotify-control
   node auth.js
   ```
   This will open a browser for you to authorize the app.
   After authorization, a `token.json` file will be created.

## Usage

### Basic Playback
```bash
# Play
node spotify.js play

# Pause
node spotify.js pause

# Next track
node spotify.js next

# Previous track
node spotify.js prev

# Toggle play/pause
node spotify.js toggle
```

### Search and Play
```bash
# Search tracks
node spotify.js search "track name"

# Play specific track (searches and plays first result)
node spotify.js play-track "song name"

# Play playlist
node spotify.js play-playlist "playlist name"

# Shuffle
node spotify.js shuffle on
node spotify.js shuffle off
```

### Volume Control
```bash
# Set volume (0-100)
node spotify.js volume 50

# Get current volume
node spotify.js volume
```

### Status
```bash
# Get current playback status
node spotify.js status

# Get current device
node spotify.js device

# List available devices
node spotify.js devices
```

## Integration with Home Assistant

If you have Spotify integration in Home Assistant, you can also control it via:
```bash
# List media players
curl -s "$HA_URL/api/states" -H "Authorization: Bearer $HA_TOKEN" | \
  grep -i spotify

# Play track via HA
curl -s -X POST "$HA_URL/api/services/media_player/play_media" \
  -H "Authorization: Bearer $HA_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"entity_id": "media_player.spotify", "media_content_id": "spotify:track:TRACK_ID", "media_content_type": "music"}'
```

## Notes

- Requires Spotify Premium account
- Tokens expire after 1 hour - the script auto-refreshes if refresh token is available
- Make sure Spotify is open on a device before controlling playback
- For best results, have Spotify open on phone, computer, or connected speakers
