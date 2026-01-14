#!/bin/bash
# Clear a shopping list
# Usage: clear-list.sh "list"

LIST="$1"
LISTS_FILE="/home/node/clawd/lists/shopping-list.md"

[[ -z "$LIST" ]] && echo "Error: No list name provided" && exit 1
[[ ! -f "$LISTS_FILE" ]] && echo "No shopping lists yet" && exit 0

# Check if list exists
if ! grep -q "^## $LIST" "$LISTS_FILE"; then
    echo "List \"$LIST\" not found"
    exit 1
fi

# Remove all items from the list (keep the header)
# Using sed to delete lines between the header and the next header
sed -i "/^## $LIST$/,/^## /{ /^## $LIST$/!{/^## /!d} }" "$LISTS_FILE"

echo "✅ Cleared $LIST list"
