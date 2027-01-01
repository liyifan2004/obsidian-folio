# MultiFolio User Guide

> This is the complete documentation. The README only carries the intro and the most common entry points — details live here.

## Dual Pane Mode

- **Primary View** on the left, **Next Screen** on the right
- Synchronized scrolling
- Perfect for continuous reading

![Dual pane mode in action](../assets/dual-pane.webp)

## Triple Pane Mode

- **Previous Screen** on the left, **Primary View** in the center, **Next Screen** on the right
- See what comes before and after your current position
- Complete context awareness while editing

![Triple pane mode in action](../assets/triple-pane.webp)

## Smart Synchronization

- Real-time bidirectional scroll sync
- Supports Edit, Preview, and Source modes
- Adjustable overlap between panes (0–10 lines, estimated from the note line height)
- Seamless mode switching

## Visual Indicators

- **Role badges** — every pane shows a role badge (main / left / right) in the view header and a matching badge on its tab, so same-named tabs are easy to tell apart
- **Follow badge** — follower panes show a link icon with "Follows main" in the view header
- **Seam** — the divider between the panes uses the accent color as a semantic follow-relation band
- **Active pane** — the focused pane's title and role badge use normal text color; other panes stay muted
- **Document edges** — when a follower has no content before or after the main pane, it shows "Start of document" / "End of document" (secondary text color, readable contrast) instead of repeating the main pane's text
- **Status bar clearance** — the right follower reserves bottom space so its last line is not covered by the status bar

## Easy Controls

- Toolbar icon with mode selection menu
- Quick keyboard shortcuts
- One-click mode switching
- Automatic cleanup when closing panes

## Usage

### Toolbar menu

Click the ◪ icon in the left toolbar to open MultiFolio's mode selection menu:

- **Dual Pane Mode** — main + right follower
- **Triple Pane Mode** — left + main + right followers
- **Stop** — close all follower panes

### Commands

All commands can be found in the Command Palette (Ctrl/Cmd + P):

| Command | Description |
|---------|-------------|
| Toggle Dual Pane Mode | Enable/disable dual pane workspace |
| Toggle Triple Pane Mode | Enable/disable triple pane workspace |
| Stop Synchronized Reading | Close all workspace panes |
| Page Up | Scroll up by one page |
| Page Down | Scroll down by one page |
| Double Page Up | Scroll up by two pages |
| Double Page Down | Scroll down by two pages |

### Recommended hotkeys

- **Dual Pane Mode**: `Ctrl/Cmd + Shift + D`
- **Triple Pane Mode**: `Ctrl/Cmd + Shift + T`
- **Stop synchronized reading**: `Ctrl/Cmd + Shift + Q`
- **Page Up**: `Ctrl/Cmd + ↑`
- **Page Down**: `Ctrl/Cmd + ↓`

## Settings

The first section shows the current status (not active / dual pane / triple pane, with the bound file name) and how to start.

### Content overlap

Adjust the number of overlapping lines between panes (0–10 lines, estimated from the note line height):

- **0**: No overlap, clean page breaks
- **2–3**: Recommended for smooth reading
- **5–10**: More context continuity

### Appearance

Interface language is automatically detected from Obsidian settings (English, 简体中文 / 繁體中文, 日本語, 한국어, Français, Deutsch, Español, العربية).

### Hotkeys

Each command row is a button: click it to open Obsidian settings → hotkeys with that command filtered.

![Folio settings page](../assets/settings.png)

## Use cases

**For writers** — see previous context while writing, preview upcoming sections, maintain narrative flow across long documents.

**For readers** — read without page-turning interruptions, seamless scrolling, perfect for novels and long articles.

**For translators** — source text on the left, translation on the right, reference the next section while working.

**For reviewers** — compare sections side by side, full document context, efficient proofreading workflow.

## Compatibility

- Obsidian v1.13.0+
- Desktop only: Windows, macOS, Linux. MultiFolio splits the workspace into side-by-side panes, which requires the desktop layout — mobile is not supported.
- Supports Edit, Preview, and Source modes
- Works with all Markdown content

## Credits

This plugin is based on the original Folio plugin by [adeyahya](https://github.com/adeyahya). Thanks to the original author for the great idea and implementation.
