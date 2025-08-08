# Attention Sites Blocker (Chrome MV3)

A simple extension to help you avoid distracting sites. Add patterns to a block list; matching tabs are closed automatically.

## Features
- Manage a block list from the popup or options page
- Supports simple substring and `*` wildcard patterns (e.g., `*facebook.com*`, `https://twitter.com/*`)
- Closes matching tabs as soon as they start loading

## Load in Chrome
1. Open chrome://extensions
2. Enable "Developer mode"
3. Click "Load unpacked" and select this folder

## Usage
- Click the extension icon to open the popup:
  - "Add current site" quickly blocks the active tab's hostname.
  - Add custom patterns via the input; remove with the list buttons.
- Or open the options page to edit the list as text (one per line).

## Matching Rules
- If a pattern contains `*`, it is treated as a wildcard regex equivalent.
- Otherwise, it's a case-insensitive substring tested against the full URL and `origin + path + query`.
- Examples:
  - `*facebook.com*` blocks any Facebook URL
  - `https://twitter.com/*` blocks Twitter paths on https
  - `reddit.com` blocks any URL containing `reddit.com`

## Privacy
Your block list is stored in Chrome sync storage; it stays on your Google account and syncs across your Chrome profiles (if sync is enabled).

## Notes
- Some pages (like Chrome Web Store, chrome:// pages) are restricted; tabs may not be modifiable.
- If a tab briefly flashes before closing, that's normal; we close on update events as early as possible.
