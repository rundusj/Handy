# Handy

Personal home and vehicle maintenance tracker for one person. Handy keeps assets, systems, maintenance items, and service logs in the browser with IndexedDB. There is no login and no server database.

The landing screen lists top-level assets. Open one to see its systems, then open a system to see its items.

Starter assets:

- Home: HVAC with 5 example filters in 3 sizes, kitchen RO with 5 example filters, private well, septic system, and smart locks. Part numbers are left blank.
- Car 1 and Car 2: each starts with one system named Vehicle. The year, model, and location are left blank so they can be filled in.
- Shed and Yard start empty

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

- Create, edit, delete, and reorder top-level assets and the systems inside them
- Create, edit, and delete systems, including custom types such as pool or generator
- Add any number of assets, systems, items, custom fields, parts, and service logs
- Duplicate an item or a whole system with its items
- Data and JSON backups are version 4. Import still reads version 1, version 2, and version 3 backups and maps old assets into the hierarchy
- Track maintenance items by time, mileage, or both, whichever comes first
- Keep custom fields such as filter size, MERV, TDS, PSI, or serial number
- Add, rename, reorder, and duplicate items
- Record a baseline last-service date and mileage on an item when there is no log
- Log service for one item or several items in the same system, with date, mileage, parts, measurements, notes, cost, and photos
- See items that are not logged yet, overdue, due soon (14 days or 500 miles), and upcoming
- Quick-add from a sentence, or attach a camera/file photo
- Review in-browser OCR text from labels, receipts, and lab reports before saving
- Browse history for one asset or all assets
- Export JSON (including photos) or CSV logs, and import a JSON backup

Data stays in this browser. Export a backup before clearing site data or switching devices.

OCR uses Tesseract.js. Worker, WebAssembly, and English language files are bundled in `public/tesseract`, so recognition does not need a paid API or API key. After the app files are loaded, OCR can run offline.

## First run

On first launch with an empty database, Handy seeds the starter assets and example items. Last-service dates are left empty, so those items appear under **Not logged yet**. Seeding does not overwrite data you already entered, and a later starter-data change does not add or replace items in a browser that already has saved data. You can edit or delete any seeded asset or item.

JSON backups are versioned. Import reads the current backup format and the previous version 1 format.
