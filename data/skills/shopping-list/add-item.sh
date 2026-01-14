#!/bin/bash
# Add item to shopping list
# Usage: add-item.sh "item" "list"

ITEM="$1"
LIST="${2:-shopping}"
LISTS_FILE="/home/node/clawd/lists/shopping-list.md"

[[ -z "$ITEM" ]] && echo "Error: No item provided" && exit 1

# Create lists directory if needed
mkdir -p "$(dirname "$LISTS_FILE")"

# Create file if it doesn't exist
if [[ ! -f "$LISTS_FILE" ]]; then
    echo "# Shopping List" > "$LISTS_FILE"
    echo "" >> "$LISTS_FILE"
fi

# Check if list section exists
if ! grep -q "^## $LIST" "$LISTS_FILE"; then
    # Add new list section
    echo "## $LIST" >> "$LISTS_FILE"
fi

# Check if item already exists in the list (case-insensitive)
if grep -i "^## $LIST" "$LISTS_FILE" -A 100 | grep -q "^\- \[[ x]\] $ITEM$"; then
    echo "⚠️ Item already exists in $LIST list"
    exit 0
fi

# Add item after the list header
# Find the line number of the list header
LINE_NUM=$(grep -n "^## $LIST" "$LISTS_FILE" | cut -d: -f1)

# Insert item after the header
sed -i "${LINE_NUM}a- [ ] $ITEM" "$LISTS_FILE"

echo "✅ Added \"$ITEM\" to $LIST list"
