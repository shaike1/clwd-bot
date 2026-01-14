# Spotify Control Skill

הסקריפט הזה מאפשר לך לשלוט ב-Spotify דרך CLI!

## התקנה ראשונית

### 1. קבלת פרטי התחברות ל-Spotify

1. תכנס ל- https://developer.spotify.com/dashboard
2. התחבר לחשבון שלך
3. לחץ על "Create App"
4. מלא את השדות:
   - App name: `Clawdbot Spotify Control` (או משהו אחר)
   - App description: מה שתרצה
   - Redirect URI: הוסף את `http://localhost:8888/callback`
5. לחץ "Save"
6. העתק את ה-Client ID וה-Client Secret

### 2. הגדרת משתני סביבה

ערוך את הקובץ `~/.clawdbot/clawdbot.json` והוסף:

```json
{
  "env": {
    "SPOTIFY_CLIENT_ID": "ה-CLIENT-ID-שלך",
    "SPOTIFY_CLIENT_SECRET": "ה-CLIENT-SECRET-שלך",
    "SPOTIFY_REDIRECT_URI": "http://localhost:8888/callback"
  }
}
```

### 3. אימות (פעם אחת)

רץ את הפקודה:

```bash
cd /home/node/clawd/skills/spotify-control
node auth.js
```

הפקודה תפתח לינק בדפדפן. לחץ עליו, אשר את הגישה, וזהו!

## שימוש

```bash
cd /home/node/clawd/skills/spotify-control

# נגן
node spotify.js play

# השהה
node spotify.js pause

# החלף מצב
node spotify.js toggle

# הבא
node spotify.js next

# קודם
node spotify.js prev

# ווליום (0-100)
node spotify.js volume 50
node spotify.js volume  # לראות את הווליום הנוכחי

# חיפוש
node spotify.js search "queen bohemian rhapsody"

# לנגן שיר מחיפוש
node spotify.js play-track "queen bohemian rhapsody"

# לנגן פלייליסט
node spotify.js play-playlist "chill"

# מצב סגירה (Shuffle)
node spotify.js shuffle on
node spotify.js shuffle off

# סטטוס
node spotify.js status

# מכשירים זמינים
node spotify.js devices
```

## דוגמאות

```bash
# לנגן שיר מסוים
node spotify.js play-track "coldplay viva la vida"

# לחפש מוזיקה
node spotify.js search "rock"

# להפחית ווליום
node spotify.js volume 30

# לראות מה מתנגן
node spotify.js status
```

## פתרון בעיות

**בעיה: Token expired**
- הסקריפט מרענן את ה-token אוטומטית אם יש refresh_token
- אם לא, תרוץ שוב `node auth.js`

**בעיה: No active device**
- פתח את Spotify בטלפון/מחשב לפני שמשתמשים בסקריפט
- או תרוץ `node spotify.js devices` כדי לראות מה זמין

**בעיה: אינטרנט**
- וודא שיש חיבור לאינטרנט (צריך להתחבר ל-Spotify API)

## דרישות

- Spotify Premium
- חיבור לאינטרנט
- Node.js
