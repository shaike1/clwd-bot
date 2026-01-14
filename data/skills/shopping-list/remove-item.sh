#!/bin/bash
# Remove item from shopping list
# Usage: remove-item.sh "item" "list"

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

# Use sed to remove the item - escape special characters
ESCAPED_ITEM=$(printf '%s\n' "$ITEM" | sed 's/[&/\]/\\&/g')

# Check if item exists (either checked or unchecked)
if grep "^## $LIST" -A 100 "$LISTS_FILE" | grep -q "^\- \[[x ]\] $ESCAPED_ITEM$"; then
    # Remove the line with the item
    sed -i "/^## $LIST/,/^## /{/^\- \[[x ]\] ${ESCAPED_ITEM}$/d}" "$LISTS_FILE"
    echo "✅ Removed \"$ITEM\" from $LIST list"
else
    echo "⚠️ Item \"$ITEM\" not found in $LIST list"
    exit 1
fi
