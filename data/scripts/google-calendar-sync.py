#!/usr/bin/env python3
"""
Google Calendar Sync - סנכרון דו-כיווני
1. קריאה אירועים מ-Google Calendar
2. כתיבה אירועים ל-Google Calendar מ-events.md
3. סנכרון אוטומטי
"""

import os
import json
import re
from datetime import datetime, timedelta
from typing import List, Dict, Optional

try:
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from google.auth.transport.requests import Request
    from googleapiclient.discovery import build
    from googleapiclient.errors import HttpError
except ImportError:
    print("Installing required packages...")
    os.system("pip3 install --quiet google-auth-oauthlib google-api-python-client")
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from google.auth.transport.requests import Request
    from googleapiclient.discovery import build
    from googleapiclient.errors import HttpError


# קבועים
SCOPES = ['https://www.googleapis.com/auth/calendar']
CREDENTIALS_FILE = '/home/node/.credentials/google-calendar-credentials.json'
TOKEN_FILE = '/home/node/.credentials/google-calendar-token.json'
EVENTS_FILE = '/home/node/clawd/events/events.md'


def get_credentials() -> Optional[Credentials]:
    """קבלת קרידנשיאלים מ-JSON קיים או יצירת חדשים"""
    creds = None

    if os.path.exists(TOKEN_FILE):
        creds = Credentials.from_authorized_user_file(TOKEN_FILE)

    # אם אין קרידנשיאלים תקפים, נצטרך לרענן
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not os.path.exists(CREDENTIALS_FILE):
                print(f"❌ Missing credentials file: {CREDENTIALS_FILE}")
                print("Please create a Google Cloud project and download OAuth 2.0 credentials")
                return None

            flow = InstalledAppFlow.from_client_secrets_file(
                CREDENTIALS_FILE, SCOPES)
            creds = flow.run_local_server(port=0)

        with open(TOKEN_FILE, 'w') as token:
            token.write(creds.to_json())

    return creds


def get_calendar_service():
    """יצירת שירות Google Calendar"""
    creds = get_credentials()
    if not creds:
        return None

    try:
        service = build('calendar', 'v3', credentials=creds)
        return service
    except Exception as e:
        print(f"❌ Error building calendar service: {e}")
        return None


def parse_date_hebrew(date_str: str) -> str:
    """המרת תאריך עברי DD.MM.YYYY לפורמט Google Calendar"""
    try:
        # נסה לנתח בפורמט DD.MM.YYYY
        parts = date_str.strip().split('.')
        if len(parts) == 3:
            day, month, year = parts
            return f"{year}-{month.zfill(2)}-{day.zfill(2)}"
    except:
        pass
    return date_str


def parse_time_hebrew(time_str: str) -> str:
    """המרת שעה לפורמט ISO"""
    try:
        if ':' in time_str:
            return time_str.strip() + ":00"
    except:
        pass
    return "00:00:00"


def read_events_from_md() -> List[Dict]:
    """קריאת אירועים מ-events.md"""
    events = []

    if not os.path.exists(EVENTS_FILE):
        print(f"❌ Events file not found: {EVENTS_FILE}")
        return events

    with open(EVENTS_FILE, 'r', encoding='utf-8') as f:
        content = f.read()

    # פונקציה לחלץ אירועים מסעיף מסוים
    def extract_events(section, event_type):
        # חיפוש הסעיף
        section_pattern = rf'## {section}\n\|.*\n\|.*\n\|.*\n\|.*\n((?:\|.*\n)*)'
        match = re.search(section_pattern, content)

        if not match:
            return

        for line in match.group(1).split('\n'):
            if line.startswith('|') and line != '|':
                parts = [p.strip() for p in line.split('|')]
                if len(parts) >= 4 and parts[1] and parts[1] != 'תאריך':
                    date_str = parse_date_hebrew(parts[1])
                    time_str = parse_time_hebrew(parts[3])
                    name = parts[2]

                    event = {
                        'type': event_type,
                        'name': name,
                        'date': date_str,
                        'time': time_str,
                        'original_date': parts[1]
                    }
                    events.append(event)

    # חילוץ אירועים מכל הסעיפים
    extract_events('ימי הולדת', 'birthday')
    extract_events('תורים', 'appointment')
    extract_events('מפגשים', 'meeting')
    extract_events('חגים ואירועים מיוחדים', 'special')

    return events


def sync_to_google_calendar(service, dry_run=False):
    """סנכרון אירועים ל-Google Calendar"""
    events = read_events_from_md()

    if not events:
        print("ℹ️ No events found in events.md")
        return

    print(f"📅 Found {len(events)} events to sync...")

    calendar_id = 'Family'

    for event in events:
        # יצירת אירוע בפורמט Google Calendar
        start_datetime = f"{event['date']}T{event['time']}"
        end_datetime = f"{event['date']}T{event['time']}"

        # הוספת שעה לסוף האירוע
        if event['time'] != '00:00:00':
            try:
                start_dt = datetime.fromisoformat(start_datetime)
                end_dt = start_dt + timedelta(hours=1)
                end_datetime = end_dt.strftime("%Y-%m-%dT%H:%M:%S")
            except:
                end_datetime = f"{event['date']}T23:59:59"

        # קביעת צבע לפי סוג האירוע
        color_map = {
            'birthday': '11',  # אדום
            'appointment': '5',  # כחול
            'meeting': '3',  # ירוק
            'special': '6'   # צהוב
        }
        color_id = color_map.get(event['type'], '1')

        # יצירת האירוע
        google_event = {
            'summary': event['name'],
            'colorId': color_id,
            'start': {
                'dateTime': start_datetime,
                'timeZone': 'Asia/Jerusalem',
            },
            'end': {
                'dateTime': end_datetime,
                'timeZone': 'Asia/Jerusalem',
            },
        }

        if dry_run:
            print(f"  [DRY RUN] Would sync: {event['name']} on {event['date']}")
            continue

        try:
            # בדיקה אם האירוע כבר קיים
            time_min = f"{event['date']}T00:00:00Z"
            time_max = f"{event['date']}T23:59:59Z"

            existing = service.events().list(
                calendarId=calendar_id,
                timeMin=time_min,
                timeMax=time_max,
                q=event['name']
            ).execute()

            if not existing.get('items', []):
                # יצירת אירוע חדש
                created_event = service.events().insert(
                    calendarId=calendar_id,
                    body=google_event
                ).execute()
                print(f"  ✅ Created: {event['name']} on {event['date']}")
            else:
                print(f"  ⏭️  Already exists: {event['name']}")

        except HttpError as e:
            print(f"  ❌ Error syncing {event['name']}: {e}")


def sync_from_google_calendar(service, days_ahead=30):
    """קריאת אירועים מ-Google Calendar ועדכון events.md"""
    calendar_id = 'primary'
    time_min = datetime.now().isoformat() + 'Z'
    time_max = (datetime.now() + timedelta(days=days_ahead)).isoformat() + 'Z'

    try:
        events_result = service.events().list(
            calendarId=calendar_id,
            timeMin=time_min,
            timeMax=time_max,
            singleEvents=True,
            orderBy='startTime'
        ).execute()

        events = events_result.get('items', [])

        if not events:
            print("ℹ️ No upcoming events in Google Calendar")
            return

        print(f"📅 Found {len(events)} events in Google Calendar")
        # כאן אפשר להוסיף לוגיקה לעדכון events.md
        print("  ℹ️ To add sync from Google Calendar, please let me know which events to track")

    except HttpError as e:
        print(f"❌ Error reading from Google Calendar: {e}")


def main():
    """פונקציה ראשית"""
    import sys

    service = get_calendar_service()
    if not service:
        print("❌ Could not connect to Google Calendar")
        print("\nTo set up:")
        print("1. Go to https://console.cloud.google.com")
        print("2. Create a project and enable Calendar API")
        print("3. Create OAuth 2.0 credentials (Desktop app)")
        print("4. Save as:", CREDENTIALS_FILE)
        sys.exit(1)

    action = sys.argv[1] if len(sys.argv) > 1 else 'sync-to'

    if action == 'sync-to':
        print("🔄 Syncing TO Google Calendar...")
        sync_to_google_calendar(service, dry_run=False)
    elif action == 'sync-from':
        print("🔄 Syncing FROM Google Calendar...")
        sync_from_google_calendar(service)
    elif action == 'sync-both':
        print("🔄 Syncing BOTH ways...")
        sync_to_google_calendar(service)
        sync_from_google_calendar(service)
    elif action == 'dry-run':
        print("🔍 Dry run (no changes)...")
        sync_to_google_calendar(service, dry_run=True)
    else:
        print(f"Unknown action: {action}")
        print("Usage: python3 google-calendar-sync.py [sync-to|sync-from|sync-both|dry-run]")


if __name__ == '__main__':
    main()
