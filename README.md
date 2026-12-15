# Odin

A personal operating system: daily dashboard, tasks, notes and a habit tracker.
One app, one repository. Data is stored locally on your device (IndexedDB).
Works as an installable web app (PWA) on iOS and in any desktop browser.

## Features
- Today view: tasks due today or overdue
- Tasks with due dates
- Notes
- Habit and activity tracker with 7-day totals
- JSON backup and restore
- Offline support

## Tech
TypeScript, React, Next.js 14, Dexie (IndexedDB).

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Deploy
1. Push to GitHub.
2. Import the repo on vercel.com and click Deploy.
3. Every push to `main` redeploys automatically.

## Install on your devices
- **Windows:** open the site in Edge or Chrome, click the install icon in the address bar.
- **iPhone:** open the site in Safari, tap Share, then Add to Home Screen.

## Data
Data is stored per device and per browser. Use the Backup tab to export
a JSON file and import it on another device. Importing replaces existing data.

## License
MIT
