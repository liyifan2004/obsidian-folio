# MultiFolio

An Obsidian plugin that enables synchronized dual-pane or triple-pane reading/writing experience. View current screen and adjacent content simultaneously with perfectly synchronized scrolling.

## ✨ Features

### 📖 Dual Pane Mode
- **Main Editor** on the left
- **Next Screen** on the right
- Synchronized scrolling
- Perfect for continuous reading

### 📚 Triple Pane Mode
- **Previous Screen** on the left
- **Main Editor** in the center
- **Next Screen** on the right
- Complete context awareness while editing
- See what comes before and after your current position

### ⚡ Smart Synchronization
- Real-time bidirectional scroll sync
- Supports Edit, Preview, and Source modes
- Adjustable overlap between panes (0-10 lines)
- Seamless mode switching

### 🎮 Easy Controls
- Toolbar icon with mode selection menu
- Quick keyboard shortcuts
- One-click mode switching
- Automatic cleanup when closing panes

## 📦 Installation

### From Obsidian Community Plugins
1. Open Settings → Community Plugins
2. Search for "MultiFolio"
3. Install and Enable

### Manual Installation
1. Download the latest release from GitHub
2. Extract to `.obsidian/plugins/`
3. Enable in Settings → Community Plugins

### Requirements
- Obsidian 1.13.0 or later
- Desktop only: MultiFolio splits the workspace into side-by-side panes, which requires the desktop layout. It is not available on mobile.

## 🚀 Usage

### Toolbar Menu
Click the ◪ icon in the left toolbar to open the mode selection menu:

- **Dual Pane Mode** - Main + Right follower
- **Triple Pane Mode** - Left + Main + Right followers
- **Stop** - Close all follower panes

### Commands
All commands can be found in Command Palette (Ctrl/Cmd + P):

| Command | Description |
|---------|-------------|
| Toggle Dual Pane Mode | Enable/disable dual pane view |
| Toggle Triple Pane Mode | Enable/disable triple pane view |
| Stop Synchronized Reading | Close all follower panes |
| Page Up (Both Panes) | Scroll up by one page |
| Page Down (Both Panes) | Scroll down by one page |
| Double Page Up | Scroll up by two pages |
| Double Page Down | Scroll down by two pages |

### Recommended Hotkeys
- **Dual Pane Mode**: `Ctrl/Cmd + Shift + D`
- **Triple Pane Mode**: `Ctrl/Cmd + Shift + T`
- **Stop**: `Ctrl/Cmd + Shift + Q`
- **Page Up**: `Ctrl/Cmd + ↑`
- **Page Down**: `Ctrl/Cmd + ↓`

## ⚙️ Settings

### Content Overlap
Adjust the number of overlapping lines between panes (0-10 lines):
- **0**: No overlap, clean page breaks
- **2-3**: Recommended for smooth reading
- **5-10**: More context continuity

### Language
Interface language is automatically detected from Obsidian settings.

## 🎯 Use Cases

### For Writers
- See previous context while writing
- Preview upcoming sections
- Maintain narrative flow across long documents

### For Readers
- Read without page-turning interruptions
- Seamless scrolling experience
- Perfect for novels and long articles

### For Translators
- Source text on left
- Translation on right
- Reference next section while working

### For Reviewers
- Compare sections side by side
- Full document context
- Efficient proofreading workflow

## 🤝 Feedback & Support

- 📖 [Documentation](https://github.com/liyifan2004/obsidian-folio)
- 🐛 [Report Issues](https://github.com/liyifan2004/obsidian-folio/issues)
