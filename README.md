# QuickDial

A beautiful, friendly Google Chrome extension that replaces the default New Tab page with a custom speed dial grid of your favorite shortcuts and an integrated Google search bar. It also features a quick-access toolbar popup.

Designed with **Google Material 3** guidelines, it is fully responsive, clean, and highly customizable.

---

## Features

- **Custom Grid of Speed Dials**: Add, edit, and reorganize your shortcuts on the fly.
- **M3 Hover & State Transitions**: Fast and tactile animations (`200ms` decelerate transition, subtle `translateY` elevation shifts, and authentic `8%/12%` opacity state overlay layers).
- **Custom Icon URLs**: Provide custom icon links (e.g. from LobeHub or SVGs). The extension will automatically download and store them offline as Base64 data URIs.
- **Self-Healing Favicon Sourcing**: Favicons load directly from websites. If a domain blocks direct fetching (e.g., login walls), it cascades to Google's cached service, and then to initials-based color badges.
- **Integrated Search**: A central Google search bar that can be toggled on or off.
- **Toolbar Action Dropdown**: Click the extension icon in your toolbar to open a compact grid overlay of your dials.
- **Import / Export**: Backup and restore your configurations as a portable JSON file.
- **Modern Themes**: Swap themes inside the settings drawer:
  - Material Dark (Default)
  - Material Light
  - Glassmorphic presets (Deep Space, Aurora, Sunset Glow, Cyberpunk, Forest Mist)

---

## Installation (Developer Mode)

To run this extension locally:

1. **Clone the repository**:
   ```bash
   git clone git@github.com:e2escobar/quickdial.git
   cd quickdial
   ```
2. **Load as Unpacked Extension**:
   - Open Google Chrome and navigate to `chrome://extensions/`.
   - Enable **Developer mode** (toggle switch in the top-right corner).
   - Click the **Load unpacked** button in the top-left.
   - Select the `quickdial` folder containing this repository.
3. Open a new tab and start customizing!
