# Digi Manager — Digi Nepal (PWA)

Standalone phone app for Digi Nepal: premium accounts, Gmail/Outlook records,
customers with validity alerts, sales & spends with profit. All data is stored
in the phone's localStorage — no server, no account. PIN lock + JSON backup
export/import in Settings.

## Files
- `index.html` — UI shell (tabs: Home, Accounts, Emails, Customers, Money, Settings)
- `style.css` — dark black/white/red mobile theme
- `app.js` — all app logic (localStorage key `digiManagerV1`)
- `sw.js` — service worker, caches the app shell (cache `digi-manager-v1`)
- `manifest.json` — PWA manifest (name "Digi Manager", standalone)
- `icons/` — final brand icons (do not regenerate)

## Deploy (any static host)
Upload this whole folder as-is — no build step. On Vercel: create a NEW
project named `digi-manager` (do NOT use the digi-nepal-deploy project),
framework preset "Other", no build command, output = root.

## Install on phone
Open the live URL in Chrome (Android) → ⋮ menu → "Add to Home screen",
or Safari (iPhone) → Share → "Add to Home Screen". First open asks to set
a 4-digit PIN.
