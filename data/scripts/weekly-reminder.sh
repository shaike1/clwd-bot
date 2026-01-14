#!/bin/bash
# תזכורת שבועית - רץ ב-8:00 בראשון
# שולח תזכורות לאירועים השבוע

EVENTS_FILE="/home/node/clawd/events/events.md"
PHONES="+972525173322 +972503219663"
MEMORY_FILE="/home/node/clawd/memory/$(date +%Y-%m-%d).md"

# קבלת תאריכי השבוע
TODAY=$(date +%d.%m.%Y)
TODAY_ISO=$(date +%Y-%m-%d)

# חישוב תאריכי השבוע (ראשון עד שבת)
for i in {0..6}; do
    WEEK_DATES[$i]=$(date -d "$TODAY_ISO +$i days" +%d.%m.%Y)
    WEEK_DAYS[$i]=$(date -d "$TODAY_ISO +$i days" +%A)
done

echo "📅 Weekly Reminder - Week of $TODAY"
echo "=================================="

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

# פונקציה לחלץ אירועים לטווח תאריכים
get_week_events() {
    local section="$1"
    local events=""

    for i in {0..6}; do
        local date="${WEEK_DATES[$i]}"
        local day_name="${WEEK_DAYS[$i]}"
        local day_events=$(awk -v date="$date" -F'|' '
            NR==FNR && $0 ~ /^##.*'"$section"'/ { found=1; next }
            NR==FNR && /^##/ { if(found) exit; found=0; next }
            NR==FNR && found && NF>=3 && $1 ~ date {
                print $0
            }
            ' "$EVENTS_FILE" "$EVENTS_FILE")

        if [ -n "$day_events" ]; then
            events="$events$day_name ($date):\n$day_events"
        fi
    done

    echo "$events"
}

# בניית הודעת התזכורת השבועית
REMINDER="📅 *תזכורת שבועית - השבוע מ- $(date -d "$TODAY_ISO" +%d/%m/%Y) עד $(date -d "$TODAY_ISO +6 days" +%d/%m/%Y)*\n\n"

# בדיקת ימי הולדת
BIRTHDAYS=$(get_week_events "ימי הולדת")
if [ -n "$BIRTHDAYS" ]; then
    REMINDER="$REMINDER🎂 *ימי הולדת השבוע:*\n$BIRTHDAYS\n\n"
fi

# בדיקת תורים
APPOINTMENTS=$(get_week_events "תורים")
if [ -n "$APPOINTMENTS" ]; then
    REMINDER="$REMINDER🏥 *תורים השבוע:*\n$APPOINTMENTS\n\n"
fi

# בדיקת מפגשים
MEETINGS=$(get_week_events "מפגשים")
if [ -n "$MEETINGS" ]; then
    REMINDER="$REMINDER👥 *מפגשים השבוע:*\n$MEETINGS\n\n"
fi

# בדיקת חגים ואירועים מיוחדים
SPECIAL=$(get_week_events "חגים ואירועים מיוחדים")
if [ -n "$SPECIAL" ]; then
    REMINDER="$REMINDER🎉 *אירועים מיוחדים השבוע:*\n$SPECIAL\n\n"
fi

# אם אין אירועים השבוע
if [ -z "$BIRTHDAYS" ] && [ -z "$APPOINTMENTS" ] && [ -z "$MEETINGS" ] && [ -z "$SPECIAL" ]; then
    REMINDER="$REMINDER✨ השבוע אין אירועים מתוכננים!"
else
    REMINDER="$REMINDER💡 *לא לשכוח לבדוק את רשימת הקניות!*"
fi

# שליחה לכל המספרים
for phone in $PHONES; do
    send_whatsapp "$REMINDER" "$phone"
done

echo "✅ Sent weekly reminder to: $PHONES"

# רישום ביומן
mkdir -p /home/node/clawd/memory
echo "$(date) - שלח תזכורת שבועית" >> "$MEMORY_FILE"
