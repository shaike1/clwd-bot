---
name: shopping-list
description: Manage shopping lists - add, view, check off, and remove items. Stores lists in markdown files.
metadata: {"clawdbot":{"emoji":"🛒","requires":{"bins":["bash","jq"]}}}
---

# Shopping List

Manage your shopping lists with natural language. Items are stored in markdown files for easy editing.

## Usage

### Adding Items
Just say what you need:
- "Add milk to shopping list"
- "Add eggs, bread, and butter"
- "I need to buy bananas"
- "Don't forget to get detergent"

### Viewing the List
- "Show shopping list"
- "What's on the shopping list?"
- "Check the shopping list"

### Checking Off Items
- "Check off milk"
- "Mark bread as bought"
- "Done with eggs"
- "Remove bananas from list"

### Clearing the List
- "Clear shopping list"
- "Reset shopping list"
- "Start new shopping list"

### Multiple Lists
You can have different lists:
- "Add milk to Costco list"
- "Add apples to grocery list"
- "Show Costco list"

Default list is named "shopping"

## How It Works

1. Items are stored in `/home/node/clawd/lists/shopping-list.md`
2. Each list has its own markdown section
3. Items can be checked off with [x] or unchecked with [ ]

## List Format

```markdown
# Shopping List

## shopping
- [ ] Milk
- [ ] Eggs
- [ ] Bread
- [x] Butter

## costco
- [ ] Paper towels
- [ ] Laundry detergent

## grocery
- [ ] Apples
- [ ] Carrots
```

## Manual Commands

```bash
# View all lists
bash /home/node/clawd/skills/shopping-list/view-list.sh

# View specific list
bash /home/node/clawd/skills/shopping-list/view-list.sh costco

# Add item
bash /home/node/clawd/skills/shopping-list/add-item.sh "Milk" "shopping"

# Check off item
bash /home/node/clawd/skills/shopping-list/check-off.sh "Milk" "shopping"

# Remove item
bash /home/node/clawd/skills/shopping-list/remove-item.sh "Milk" "shopping"

# Clear a list
bash /home/node/clawd/skills/shopping-list/clear-list.sh "shopping"
```

## Agent Implementation

### Add Item

When the user says "add X to [list]":

```bash
bash /home/node/clawd/skills/shopping-list/add-item.sh "X" "list"
```

**Examples:**
```bash
bash /home/node/clawd/skills/shopping-list/add-item.sh "Milk" "shopping"
bash /home/node/clawd/skills/shopping-list/add-item.sh "Paper towels" "costco"
```

### View List

```bash
bash /home/node/clawd/skills/shopping-list/view-list.sh "list"
```

### Check Off Item

```bash
bash /home/node/clawd/skills/shopping-list/check-off.sh "item" "list"
```

### Clear List

```bash
bash /home/node/clawd/skills/shopping-list/clear-list.sh "list"
```

## Natural Language Parsing

**Add items:**
- "add milk to shopping list"
- "need milk, eggs, bread"
- "don't forget milk"
- "I need to get milk"

**View:**
- "show shopping list"
- "what's on the list"
- "shopping list?"

**Check off:**
- "check off milk"
- "milk done"
- "got milk"
- "mark milk as done"

**Clear:**
- "clear shopping list"
- "reset list"
- "new list"
