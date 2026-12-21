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

- Create, edit, and delete house systems and vehicles
- Track maintenance items by time (days, months, years) or mileage
- Log service with date, mileage, parts, measurements, notes, cost, and photos
- See overdue items, items due soon (14 days or 500 miles), and upcoming items
- Quick-add from a sentence, or attach a camera/file photo
- Review in-browser OCR text from labels, receipts, and lab reports before saving
- Browse history for one asset or all assets
- Export JSON (including photos) or CSV logs, and import a JSON backup

Data stays in this browser. Export a backup before clearing site data or switching devices.

OCR uses Tesseract.js. Worker, WebAssembly, and English language files are bundled in `public/tesseract`, so recognition does not need a paid API or API key. After the app files are loaded, OCR can run offline.

## First run

On first launch with an empty database, Handy seeds the starter assets and example items. Last-service dates are left empty. Seeding does not overwrite data you already entered. You can edit or delete any seeded asset or item.
