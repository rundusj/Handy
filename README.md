# Handy

Personal home and vehicle maintenance tracker for one person. Handy keeps assets, maintenance items, and service logs in the browser with IndexedDB. There is no login and no server database.

Starter assets for Lutz, FL:

- HVAC air filter
- Tesla Model 3 and Tesla Model Y
- Reverse osmosis (RO) water system
- Private well
- Smart locks
- Septic system

## Run locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

Other commands:

```bash
npm test
npm run typecheck
npm run build
npm run preview
```

## What you can do

- Create, edit, and delete assets, including custom types such as pool or generator
- Track maintenance items by time, mileage, or both, whichever comes first
- Keep custom fields such as filter size, MERV, TDS, PSI, or serial number
- Add, rename, reorder, and duplicate items
- Record a baseline last-service date and mileage on an item when there is no log
- Log service with date, mileage, parts, measurements, notes, cost, and photos
- See items that are not logged yet, overdue, due soon (14 days or 500 miles), and upcoming
- Quick-add from a sentence, or attach a camera/file photo
- Review in-browser OCR text from labels, receipts, and lab reports before saving
- Browse history for one asset or all assets
- Export JSON (including photos) or CSV logs, and import a JSON backup

Data stays in this browser. Export a backup before clearing site data or switching devices.

OCR uses Tesseract.js. Worker, WebAssembly, and English language files are bundled in `public/tesseract`, so recognition does not need a paid API or API key. After the app files are loaded, OCR can run offline.

## First run

On first launch with an empty database, Handy seeds the starter assets and example items. Last-service dates are left empty, so those items appear under **Not logged yet**. Seeding does not overwrite data you already entered. You can edit or delete any seeded asset or item.

JSON backups are versioned. Import reads the current backup format and the previous version 1 format.
