#!/bin/bash
# View shopping list
# Usage: view-list.sh [list]

LIST="${1:-}"
LISTS_FILE="/home/node/clawd/lists/shopping-list.md"

[[ ! -f "$LISTS_FILE" ]] && echo "No shopping lists yet" && exit 0

if [[ -z "$LIST" ]]; then
    # Show all lists
    cat "$LISTS_FILE"
else
    # Show specific list
    if grep -q "^## $LIST" "$LISTS_FILE"; then
        echo "# Shopping List"
        echo ""
        awk '
            /^## '"$LIST"'/ { in_list = 1; print ""; print; next }
            /^## / && in_list { exit }
            in_list && /^- / { print }
        ' "$LISTS_FILE"
    else
        echo "List \"$LIST\" not found"
    fi
fi
