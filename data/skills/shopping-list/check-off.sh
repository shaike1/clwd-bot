#!/bin/bash
# Check off item from shopping list
# Usage: check-off.sh "item" "list"

ITEM="$1"
LIST="${2:-shopping}"
LISTS_FILE="/home/node/clawd/lists/shopping-list.md"

[[ -z "$ITEM" ]] && echo "Error: No item provided" && exit 1
[[ ! -f "$LISTS_FILE" ]] && echo "No shopping lists yet" && exit 0

# Check if list exists
if ! grep -q "^## $LIST" "$LISTS_FILE"; then
    echo "List \"$LIST\" not found"
    exit 1
fi

# Use sed to check off the item - escape special characters
# Convert item to sed-safe pattern
ESCAPED_ITEM=$(printf '%s\n' "$ITEM" | sed 's/[&/\]/\\&/g')

# Check if item exists and is unchecked
if grep "^## $LIST" -A 100 "$LISTS_FILE" | grep -q "^\- \[ \] $ESCAPED_ITEM$"; then
    # Find the line with the item and change [ ] to [x]
    sed -i "/^## $LIST/,/^## /{s/^- \[ \] ${ESCAPED_ITEM}$/- [x] ${ESCAPED_ITEM}/}" "$LISTS_FILE"
    echo "✅ Checked off \"$ITEM\" from $LIST list"
elif grep "^## $LIST" -A 100 "$LISTS_FILE" | grep -q "^\- \[x\] $ESCAPED_ITEM$"; then
    echo "⚠️ Item \"$ITEM\" is already checked off"
else
    echo "⚠️ Item \"$ITEM\" not found in $LIST list"
    exit 1
fi
