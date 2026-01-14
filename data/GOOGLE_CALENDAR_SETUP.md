# הגדרת Google Calendar Sync

## מה עושה המערכת?

- ✅ **קריאה מ-Google Calendar** - מביאה אירועים מהיומן שלך
- ✅ **כתיבה ל-Google Calendar** - מוסיפה אירועים מ-events.md ליומן
- ✅ **סנכרון דו-כיווני** - המידע מסונכרן בשתי המערכות

## דרישות מוקדמות

המערכת דורשת את הספריות של Google. אם pip לא מותקן:

```bash
# אפשרות 1: התקנת pip
sudo apt-get install python3-pip

# אפשרות 2: שימוש ב-uv (אם מותקן)
uv pip install google-auth-oauthlib google-api-python-client

# אפשרות 3: התקנה דרך curl
curl -sS https://bootstrap.pypa.io/get-pip.py | python3
```

לאחר התקנת pip, הרץ:
```bash
pip3 install google-auth-oauthlib google-api-python-client
```

## שלבי הגדרה

### 1. יצירת Google Cloud Project

1. עבור ל- https://console.cloud.google.com
2. לחץ על "Select a project" ואז "New Project"
3. תן שם לפרויקט (למשל: "Clawdbot Calendar Sync")
4. לחץ "Create" וחכה שתיצור

### 2. הפעלת Calendar API

1. בתפריט, לחץ על "APIs & Services" > "Library"
2. חפש "Google Calendar API"
3. לחץ עליו ואז "Enable"

### 3. יצירת OAuth 2.0 Credentials

1. בתפריט, לחץ על "APIs & Services" > "Credentials"
2. לחץ "Create Credentials" > "OAuth client ID"
3. בחר "Desktop app" מהרשימה
4. תן שם (למשל: "Clawdbot")
5. לחץ "Create"
6. **חשוב!** לחץ על הכפתור הכחול "Download JSON"
7. שמור את הקובץ כ-`google-calendar-credentials.json`
8. העלה את הקובץ לשרת במיקום: `/home/node/.credentials/google-calendar-credentials.json`

### 4. הרצה ראשונית ואימות

לאחר שהקובץ `google-calendar-credentials.json` במקום (`/home/node/.credentials/`), תצטרך להריץ את הסקריפט *ממחשב מקומי שלך* (לא מתוך ה-Clawdbot).

פתח טרמינל במחשב שלך והרץ:

```bash
python3 /home/node/clawd/scripts/google-calendar-sync.py dry-run
```

זה יפתח חלון דפדפן לאימות עם Google. לחץ "Allow" לגישה ל-Calendar.

לאחר האימות המוצלח (שייצור קובץ `google-calendar-token.json` במיקום `/home/node/.credentials/`), תוכל להחזיר את ההרצה ל-Clawdbot.

**חשוב:** אם אתה מריץ את הסקריפט בשרת מרוחק ללא ממשק גרפי, ייתכן שתצטרך להגדיר OAuth עם `--noauth_local_webserver` (למתקדמים) או לוודא שאתה מחובר דרך SSH עם X11 Forwarding.

## שימוש

### סנכרון ל-Google Calendar (events.md → Google Calendar)

```bash
python3 /home/node/clawd/scripts/google-calendar-sync.py sync-to
```

### סנכרון מ-Google Calendar (Google Calendar → events.md)

```bash
python3 /home/node/clawd/scripts/google-calendar-sync.py sync-from
```

### סנכרון דו-כיווני

```bash
python3 /home/node/clawd/scripts/google-calendar-sync.py sync-both
```

### טסט בלי שינויים

```bash
python3 /home/node/clawd/scripts/google-calendar-sync.py dry-run
```

## אוטומציה

אפשר להוסיף את הסנכרון לתזכורת היומית הקיימת (`/home/node/clawd/scripts/daily-reminder.sh`):

```bash
# סנכרון עם Google Calendar לפני שליחת התזכורת
python3 /home/node/clawd/scripts/google-calendar-sync.py sync-to
```

## צבעי אירועים ב-Google Calendar

- 🎂 **ימי הולדת** - אדום
- 🏥 **תורים** - כחול
- 👥 **מפגשים** - ירוק
- 🎉 **אירועים מיוחדים** - צהוב

## טרובלשוטינג

### "Missing credentials file"
וודא שהקובץ `/home/node/.credentials/google-calendar-credentials.json` קיים

### "Invalid credentials"
מחק את `/home/node/.credentials/google-calendar-token.json` והרץ שוב

### אירועים לא מסתנכרנים
ודא שהתאריכים בפורמט הנכון: DD.MM.YYYY (למשל: 01.02.2026)
