#!/bin/bash
# תזכורת יומית - רץ ב-8:00 בבוקר
# שולח תזכורות לאירועים של היום

EVENTS_FILE="/home/node/clawd/events/events.md"
PHONES="+972525173322 +972503219663"

# קבלת התאריך הנוכחי בפורמט DD.MM.YYYY
TODAY=$(date +%d.%m.%Y)
TODAY_DAY_NAME=$(date +%A | iconv -f UTF-8 -t ASCII//TRANSLIT)

echo "📅 Daily Reminder - $TODAY ($TODAY_DAY_NAME)"
echo "================================"

# סנכרון עם Google Calendar (אופציונלי - דורש התקנת ספריות Google)
# python3 /home/node/clawd/scripts/google-calendar-sync.py sync-to 2>/dev/null || echo "ℹ️ Google Calendar sync not configured"

# פונקציה לשליחת הודעת WhatsApp
send_whatsapp() {
    local message="$1"
    local phone="$2"

    # שליחה דרך Home Assistant
    curl -X POST "https://ha.right-api.com/api/services/notify/notify" \
        -H "Authorization: Bearer $HA_TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"message\": \"$message\", \"target\": \"$phone\"}"
}

# פונקציה לחלץ אירועים להיום
get_todays_events() {
    local section="$1"
    awk -v date="$TODAY" -F'|' '
        NR==FNR && $0 ~ /^##.*'"$section"'/ { found=1; next }
        NR==FNR && /^##/ { if(found) exit; found=0; next }
        NR==FNR && found && NF>=3 && $1 ~ date {
            print $0
        }
        ' "$EVENTS_FILE" "$EVENTS_FILE"
}

# בניית הודעת התזכורת
REMINDER="📅 *תזכורת ליום עיום - $TODAY ($TODAY_DAY_NAME)*\n\n"

# בדיקת ימי הולדת
BIRTHDAYS=$(get_todays_events "ימי הולדת")
if [ -n "$BIRTHDAYS" ]; then
    REMINDER="$REMINDER🎂 *ימי הולדת היום:*\n"
    echo "$BIRTHDAYS" | while IFS='|' read -r date name time notes; do
        name=$(echo "$name" | xargs)
        time=$(echo "$time" | xargs)
        REMINDER="$REMINDER  - $name בשעה $time\n"
    done
    REMINDER="$REMINDER\n"
fi

# בדיקת תורים
APPOINTMENTS=$(get_todays_events "תורים")
if [ -n "$APPOINTMENTS" ]; then
    REMINDER="$REMINDER🏥 *תורים היום:*\n"
    echo "$APPOINTMENTS" | while IFS='|' read -r date who time notes; do
        who=$(echo "$who" | xargs)
        time=$(echo "$time" | xargs)
        REMINDER="$REMINDER  - $who בשעה $time\n"
    done
    REMINDER="$REMINDER\n"
fi

# בדיקת מפגשים
MEETINGS=$(get_todays_events "מפגשים")
if [ -n "$MEETINGS" ]; then
    REMINDER="$REMINDER👥 *מפגשים היום:*\n"
    echo "$MEETINGS" | while IFS='|' read -r date subject time notes; do
        subject=$(echo "$subject" | xargs)
        time=$(echo "$time" | xargs)
        REMINDER="$REMINDER  - $subject בשעה $time\n"
    done
    REMINDER="$REMINDER\n"
fi

# בדיקת חגים ואירועים מיוחדים
SPECIAL=$(get_todays_events "חגים ואירועים מיוחדים")
if [ -n "$SPECIAL" ]; then
    REMINDER="$REMINDER🎉 *אירועים מיוחדים היום:*\n"
    echo "$SPECIAL" | while IFS='|' read -r date event time notes; do
        event=$(echo "$event" | xargs)
        time=$(echo "$time" | xargs)
        if [ "$time" != "-" ] && [ -n "$time" ]; then
            REMINDER="$REMINDER  - $event בשעה $time\n"
        else
            REMINDER="$REMINDER  - $event\n"
        fi
    done
fi

# אם אין אירועים היום
if [ -n "$BIRTHDAYS" ] || [ -n "$APPOINTMENTS" ] || [ -n "$MEETINGS" ] || [ -n "$SPECIAL" ]; then
    # שליחה לכל המספרים
    for phone in $PHONES; do
        send_whatsapp "$REMINDER" "$phone"
    done
    echo "✅ Sent daily reminder to: $PHONES"
else
    echo "ℹ️ No events today"
fi
