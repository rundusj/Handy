import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { backupToRecords } from './backup'
import { loadSnapshot, putAsset, putItem, seedIfEmpty } from './db'
import { duplicateSystem, emptyItem } from './forms'
import { prefillCarYears } from './hierarchy'
import { migrateAsset, migrateItem } from './migrate'
import { starterData } from './seed'

async function resetDb() {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('handy')
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
    req.onblocked = () => resolve()
  })
}

describe('open-ended maintenance data', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('stores many systems and many items without a starter-data cap', async () => {
    const starter = starterData()
    await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)
    for (let index = 0; index < 8; index += 1) {
      await putAsset({
        ...starter.assets[0]!,
        id: `extra-system-${index}`,
        name: `Extra system ${index}`,
        sortOrder: 10 + index,
      })
    }
    for (let index = 0; index < 12; index += 1) {
      const item = emptyItem('seed-ro', 20 + index)
      await putItem({
        ...item,
        id: `extra-item-${index}`,
        name: `Extra filter ${index}`,
        partLines: [
          { id: `part-a-${index}`, name: 'Cartridge', partNumber: '', quantity: 1 },
          { id: `part-b-${index}`, name: 'O-ring', partNumber: '', quantity: 2 },
        ],
      })
    }
    const snapshot = await loadSnapshot()
    expect(snapshot.assets.filter((asset) => asset.placeId === 'place-home').length).toBeGreaterThanOrEqual(13)
    expect(snapshot.items.filter((item) => item.assetId === 'seed-ro')).toHaveLength(17)
    expect(snapshot.items.find((item) => item.id === 'extra-item-0')?.partLines).toHaveLength(2)
  })

  it('duplicates a system together with its items and parts', () => {
    const starter = starterData()
    const ro = starter.assets.find((asset) => asset.id === 'seed-ro')!
    const copy = duplicateSystem(ro, starter.items, 'place-home', 9)
    expect(copy.system.id).not.toBe(ro.id)
    expect(copy.system.name).toBe('RO system copy')
    expect(copy.items).toHaveLength(5)
    expect(copy.items.every((item) => item.assetId === copy.system.id)).toBe(true)
    expect(copy.items.map((item) => item.name)).toEqual(starter.items.filter((item) => item.assetId === 'seed-ro').map((item) => item.name))
    expect(copy.items[0]?.partLines[0]?.name).toBe('Sediment cartridge')
    expect(copy.items[0]?.id).not.toBe('seed-ro-sediment')
  })

  it('keeps a legacy single-part note and adds structured parts', () => {
    const item = migrateItem({
      id: 'legacy-item',
      assetId: 'seed-ro',
      name: 'Filter',
      parts: 'Old cartridge note',
      timeIntervalValue: 6,
      timeIntervalUnit: 'months',
    })
    expect(item.parts).toBe('Old cartridge note')
    expect(item.partLines).toEqual([
      expect.objectContaining({ name: 'Old cartridge note', partNumber: '', quantity: null }),
    ])

    const structured = migrateItem({
      ...item,
      partLines: [
        { id: 'p1', name: 'Sediment cartridge', partNumber: '', quantity: 1 },
        { id: 'p2', name: 'Housing O-ring', partNumber: '', quantity: 2 },
      ],
    })
    expect(structured.parts).toBe('Old cartridge note')
    expect(structured.partLines).toHaveLength(2)
  })

  it('prefills car years only when the year is unset', async () => {
    const starter = starterData()
    expect(starter.assets.find((asset) => asset.id === 'seed-model-3')?.year).toBe(2022)
    expect(starter.assets.find((asset) => asset.id === 'seed-model-y')?.year).toBe(2021)

    const unset = prefillCarYears([
      migrateAsset({ id: 'seed-model-3', name: 'Tesla Model 3', type: 'vehicle', placeId: 'place-car-1', notes: 'keep' }),
      migrateAsset({ id: 'seed-model-y', name: 'Tesla Model Y', type: 'vehicle', placeId: 'place-car-2', year: 2019 }),
    ])
    expect(unset.assets.find((asset) => asset.id === 'seed-model-3')?.year).toBe(2022)
    expect(unset.assets.find((asset) => asset.id === 'seed-model-3')?.notes).toBe('keep')
    expect(unset.assets.find((asset) => asset.id === 'seed-model-y')?.year).toBe(2019)

    await seedIfEmpty(
      starter.places,
      starter.assets.map((asset) => (asset.id === 'seed-model-3' ? { ...asset, year: null, notes: 'saved note' } : asset)),
      starter.items,
      starter.categories,
    )
    const loaded = await loadSnapshot()
    expect(loaded.assets.find((asset) => asset.id === 'seed-model-3')?.year).toBe(2022)
    expect(loaded.assets.find((asset) => asset.id === 'seed-model-3')?.notes).toBe('saved note')
    expect(loaded.assets.find((asset) => asset.id === 'seed-model-y')?.year).toBe(2021)
    expect(loaded.items).toHaveLength(starter.items.length)
  })

  it('imports an older backup and fills a missing car year', () => {
    const records = backupToRecords({
      version: 3,
      exportedAt: '2026-12-21T00:00:00.000Z',
      places: [{ id: 'place-car-1', name: 'Car 1', sortOrder: 1, notes: '', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }],
      assets: [{
        id: 'seed-model-3',
        placeId: 'place-car-1',
        name: 'Tesla Model 3',
        type: 'vehicle',
        location: 'Lutz, FL',
        specs: 'Tesla Model 3',
        notes: 'saved',
        currentMileage: 18000,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }],
      items: [{
        id: 'seed-m3-cabin',
        assetId: 'seed-model-3',
        name: 'Cabin air filter',
        parts: 'Cabin filter',
        timeIntervalValue: 24,
        timeIntervalUnit: 'months',
      }],
      logs: [],
      photos: [],
    })
    expect(records.assets[0]?.year).toBe(2022)
    expect(records.assets[0]?.notes).toBe('saved')
    expect(records.assets[0]?.currentMileage).toBe(18000)
    expect(records.items[0]?.parts).toBe('Cabin filter')
    expect(records.items[0]?.partLines[0]?.name).toBe('Cabin filter')
  })
})
