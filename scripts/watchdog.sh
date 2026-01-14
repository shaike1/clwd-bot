#!/bin/bash
# Clawdbot Watchdog - Monitors bot health and restarts if needed

HEALTH_URL="http://localhost:18789/health"
CHECK_INTERVAL=60  # Check every 60 seconds
TIMEOUT=10  # HTTP request timeout
MAX_FAILURES=3  # Restart after 3 consecutive failures

FAILURE_COUNT=0

echo "Clawdbot Watchdog started"
echo "Health check: $HEALTH_URL"
echo "Check interval: ${CHECK_INTERVAL}s"
echo "Max failures before restart: $MAX_FAILURES"
echo "---"

while true; do
  if curl -f -s --max-time "$TIMEOUT" "$HEALTH_URL" > /dev/null 2>&1; then
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Health check OK"
    FAILURE_COUNT=0
  else
    FAILURE_COUNT=$((FAILURE_COUNT + 1))
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Health check FAILED ($FAILURE_COUNT/$MAX_FAILURES)"

    if [ "$FAILURE_COUNT" -ge "$MAX_FAILURES" ]; then
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] Max failures reached, restarting clawdbot container..."

      # Restart the container
      if docker restart clawdbot > /dev/null 2>&1; then
        echo "[$(date '+%Y-%m-%d %H:%M:%S')] Container restarted successfully"
      else
        echo "[$(date '+%Y-%m-%d %H:%M:%S')] Failed to restart container!"
      fi

      # Reset failure count and wait for container to start
      FAILURE_COUNT=0
      sleep 30
      continue
    fi
  fi

  sleep "$CHECK_INTERVAL"
done
