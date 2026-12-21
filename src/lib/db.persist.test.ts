import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { backupToRecords } from './backup'
import {
  deleteAssetCascade,
  loadSnapshot,
  putAsset,
  putItem,
  putLog,
  putPhoto,
  recomputeItemLastService,
  replaceAll,
  seedIfEmpty,
} from './db'
import { starterData } from './seed'

async function resetDb() {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('handy')
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
    req.onblocked = () => resolve()
  })
}

describe('IndexedDB persistence', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('seeds once and keeps the same records after a second load', async () => {
    const starter = starterData()
    expect(await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)).toBe(true)
    const first = await loadSnapshot()
    expect(first.places.map((place) => place.name)).toEqual(['Home', 'Car 1', 'Car 2', 'Shed', 'Yard'])
    expect(first.assets).toHaveLength(7)
    expect(first.items).toHaveLength(18)
    expect(await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)).toBe(false)
    const second = await loadSnapshot()
    expect(second.assets).toHaveLength(7)
    expect(second.items).toHaveLength(18)
  })

  it('keeps a baseline, ignores a backdated log, and clears last service after the last log is deleted', async () => {
    const starter = starterData()
    await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)
    const item = (await loadSnapshot()).items.find((entry) => entry.id === 'seed-car-1-cabin')
    expect(item).toBeTruthy()
    await putItem({
      ...item!,
      baselineServiceDate: '2026-06-01',
      baselineServiceMileage: 12000,
    })
    await recomputeItemLastService('seed-car-1-cabin')
    await putLog({
      id: 'log-old',
      assetId: 'seed-car-1',
      itemId: 'seed-car-1-cabin',
      date: '2026-03-01',
      mileage: 11000,
      workDone: 'Backdated',
      parts: '',
      measurements: '',
      notes: '',
      cost: null,
      photoIds: [],
      createdAt: '2026-03-01T00:00:00.000Z',
    })
    await recomputeItemLastService('seed-car-1-cabin')
    let loaded = (await loadSnapshot()).items.find((entry) => entry.id === 'seed-car-1-cabin')
    expect(loaded?.lastServiceDate).toBe('2026-06-01')
    expect(loaded?.baselineServiceMileage).toBe(12000)

    await putItem({
      ...loaded!,
      baselineServiceDate: null,
      baselineServiceMileage: null,
    })
    await recomputeItemLastService('seed-car-1-cabin')
    loaded = (await loadSnapshot()).items.find((entry) => entry.id === 'seed-car-1-cabin')
    expect(loaded?.lastServiceDate).toBe('2026-03-01')

    const { deleteLog } = await import('./db')
    await deleteLog('log-old')
    await recomputeItemLastService('seed-car-1-cabin')
    loaded = (await loadSnapshot()).items.find((entry) => entry.id === 'seed-car-1-cabin')
    expect(loaded?.baselineServiceDate).toBeNull()
    expect(loaded?.lastServiceDate).toBeNull()
  })

  it('deletes an asset with its items, logs, and photos', async () => {
    const starter = starterData()
    await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)
    await putPhoto({
      id: 'photo-1',
      mimeType: 'image/jpeg',
      blob: new Blob(['photo'], { type: 'image/jpeg' }),
      createdAt: '2026-12-21T00:00:00.000Z',
    })
    await putLog({
      id: 'log-1',
      assetId: 'seed-hvac',
      itemId: 'seed-hvac-filter-1',
      date: '2026-12-21',
      mileage: null,
      workDone: 'Changed filter',
      parts: '',
      measurements: '',
      notes: '',
      cost: null,
      photoIds: ['photo-1'],
      createdAt: '2026-12-21T00:00:00.000Z',
    })
    await deleteAssetCascade('seed-hvac')
    const snapshot = await loadSnapshot()
    expect(snapshot.assets.some((asset) => asset.id === 'seed-hvac')).toBe(false)
    expect(snapshot.items.some((item) => item.assetId === 'seed-hvac')).toBe(false)
    expect(snapshot.logs.some((log) => log.assetId === 'seed-hvac')).toBe(false)
    expect(snapshot.photos.some((photo) => photo.id === 'photo-1')).toBe(false)
  })

  it('imports a version 1 backup and keeps last-service values with no logs', async () => {
    const records = backupToRecords({
      version: 1,
      exportedAt: '2026-12-21T00:00:00.000Z',
      assets: [
        {
          id: 'v1-hvac',
          name: 'V1 HVAC',
          type: 'house',
          location: '',
          specs: '',
          notes: '',
          currentMileage: null,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      items: [
        {
          id: 'v1-filter',
          assetId: 'v1-hvac',
          name: 'Legacy filter',
          intervalKind: 'time',
          intervalValue: 3,
          intervalUnit: 'months',
          lastServiceDate: '2025-06-15',
          lastServiceMileage: 0,
          parts: '',
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      logs: [],
      photos: [],
    })
    await replaceAll(records)
    const snapshot = await loadSnapshot()
    expect(snapshot.places.map((place) => place.name)).toEqual(['Home', 'Car 1', 'Car 2', 'Shed', 'Yard'])
    expect(snapshot.assets[0]?.name).toBe('V1 HVAC')
    expect(snapshot.assets[0]?.placeId).toBe('place-home')
    expect(snapshot.items[0]?.baselineServiceDate).toBe('2025-06-15')
    expect(snapshot.items[0]?.lastServiceDate).toBe('2025-06-15')
  })

  it('migrates a version 1 database into top-level assets without dropping records', async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('handy', 1)
      request.onupgradeneeded = () => {
        const db = request.result
        db.createObjectStore('assets', { keyPath: 'id' })
        db.createObjectStore('items', { keyPath: 'id' })
        db.createObjectStore('logs', { keyPath: 'id' })
        db.createObjectStore('photos', { keyPath: 'id' })
        db.createObjectStore('meta', { keyPath: 'key' })
      }
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction(['assets', 'items', 'meta'], 'readwrite')
        tx.objectStore('assets').put({
          id: 'seed-hvac',
          name: 'HVAC',
          type: 'house',
          location: '',
          specs: '',
          notes: 'legacy note',
          currentMileage: null,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        })
        tx.objectStore('items').put({
          id: 'legacy-filter',
          assetId: 'seed-hvac',
          name: 'Air filter',
          intervalKind: 'time',
          intervalValue: 1,
          intervalUnit: 'months',
          lastServiceDate: '2025-11-01',
          lastServiceMileage: null,
          parts: '',
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        })
        tx.objectStore('meta').put({ key: 'seeded', value: true })
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.onerror = () => reject(tx.error)
      }
      request.onerror = () => reject(request.error)
    })

    const snapshot = await loadSnapshot()
    expect(snapshot.places.map((place) => place.name)).toEqual(['Home', 'Car 1', 'Car 2', 'Shed', 'Yard'])
    expect(snapshot.assets[0]?.placeId).toBe('place-home')
    expect(snapshot.assets[0]?.notes).toBe('legacy note')
    expect(snapshot.items[0]?.name).toBe('Air filter')
    expect(snapshot.items[0]?.baselineServiceDate).toBe('2025-11-01')
  })

  it('persists an edited asset across a fresh snapshot load', async () => {
    const starter = starterData()
    await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)
    const hvac = (await loadSnapshot()).assets.find((asset) => asset.id === 'seed-hvac')
    await putAsset({ ...hvac!, name: 'HVAC edited', type: 'pool' })
    const again = await loadSnapshot()
    expect(again.assets.find((asset) => asset.id === 'seed-hvac')?.name).toBe('HVAC edited')
    expect(again.assets.find((asset) => asset.id === 'seed-hvac')?.type).toBe('pool')
  })
})
