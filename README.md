# Rotate Checkbox

An Obsidian plugin that cycles through bullet and checkbox states.

## Features

- Cycle forward or backward through states: `bullet` → `[ ]` → `[x]` → `[-]` → `bullet`
- Works with both `-` and `*` list markers (preserves your choice)
- Supports multiple selections
- Add custom checkbox characters via settings

## Commands

- **Cycle bullet/checkbox forward**: Advance to the next state
- **Cycle bullet/checkbox backward**: Return to the previous state

Assign hotkeys in Settings → Hotkeys (search for "Rotate Checkbox").

## Settings

Add additional checkbox characters to extend the cycle. For example, adding `? > !` creates:

```
bullet → [ ] → [x] → [-] → [?] → [>] → [!] → bullet
```

## Installation

### Manual

1. Clone this repo into your vault's `.obsidian/plugins/` directory
2. Run `npm install && npm run build`
3. Enable the plugin in Obsidian settings

### Development

```bash
npm install
npm run dev    # Watch mode
npm run build  # Production build
./install.sh   # Build and install to vault
```
