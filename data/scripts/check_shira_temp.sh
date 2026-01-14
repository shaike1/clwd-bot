#!/bin/bash
source /home/node/clawd/.config/homeassistant.env

# Get current temperature
TEMP=$(curl -s "$HA_URL/api/states/climate.c67d0136" -H "Authorization: Bearer $HA_TOKEN" | python3 -c "import sys, json; data=json.load(sys.stdin); print(data['attributes'].get('current_temperature', 999))" 2>/dev/null)

echo "$(date): Shira's room temperature = ${TEMP}°C"

# Check if above 26°C using Python
TEMP_CHECK=$(python3 -c "print(1 if $TEMP > 26 else 0)")
if [ "$TEMP_CHECK" = "1" ]; then
    echo "Temperature above 26°C, turning off AC"
    curl -s -X POST "$HA_URL/api/services/climate/turn_off" \
        -H "Authorization: Bearer $HA_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"entity_id": "climate.c67d0136"}'
else
    echo "Temperature below 26°C, keeping AC on"
fi

# Log to file
echo "$(date +%Y-%m-%d\ %H:%M): ${TEMP}°C" >> /home/node/clawd/logs/shira_temp.log
