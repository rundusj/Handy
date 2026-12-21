import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { getDueInfo } from './due'
import { loadSnapshot, putItem, putLog, recomputeItemLastService, seedIfEmpty } from './db'
import { starterData } from './seed'
import { applyLastService } from './service'

async function resetDb() {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('handy')
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
    req.onblocked = () => resolve()
  })
}

describe('many items in one system', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('seeds five RO filters and five HVAC filters with different parts, sizes, and intervals', () => {
    const starter = starterData()
    const ro = starter.items.filter((item) => item.assetId === 'seed-ro')
    const hvac = starter.items.filter((item) => item.assetId === 'seed-hvac')
    expect(ro).toHaveLength(5)
    expect(hvac).toHaveLength(5)
    expect(new Set(ro.map((item) => item.parts)).size).toBe(5)
    expect(new Set(ro.map((item) => `${item.timeIntervalValue}-${item.timeIntervalUnit}-${item.timeIntervalMax}`)).size).toBeGreaterThan(1)
    expect(ro.every((item) => item.fields.some((field) => field.name === 'Part number' && field.value === ''))).toBe(true)
    const sizes = hvac.map((item) => item.fields.find((field) => field.name === 'Filter size')?.value)
    expect(new Set(sizes).size).toBe(3)
    expect(sizes.every(Boolean)).toBe(true)
  })

  it('tracks due status separately for items in the same system', () => {
    const starter = starterData()
    const roSystem = starter.assets.find((asset) => asset.id === 'seed-ro')
    const sediment = {
      ...starter.items.find((item) => item.id === 'seed-ro-sediment')!,
      baselineServiceDate: '2026-06-01',
      lastServiceDate: '2026-06-01',
    }
    const membrane = {
      ...starter.items.find((item) => item.id === 'seed-ro-membrane')!,
      baselineServiceDate: '2026-06-01',
      lastServiceDate: '2026-06-01',
    }
    const polish = starter.items.find((item) => item.id === 'seed-ro-polish')!
    expect(getDueInfo(sediment, roSystem, '2026-12-21').status).toBe('overdue')
    expect(getDueInfo(membrane, roSystem, '2026-12-21').status).toBe('upcoming')
    expect(getDueInfo(polish, roSystem, '2026-12-21').status).toBe('not_logged')
  })

  it('does not add new starter items to a browser that already has saved data', async () => {
    const starter = starterData()
    await seedIfEmpty(starter.places, starter.assets, starter.items.slice(0, 1), starter.categories)
    const saved = (await loadSnapshot()).items[0]
    await putItem({ ...saved!, name: 'My saved filter', parts: 'Keep this part' })
    expect(await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)).toBe(false)
    const snapshot = await loadSnapshot()
    expect(snapshot.items).toHaveLength(1)
    expect(snapshot.items[0]?.name).toBe('My saved filter')
    expect(snapshot.items[0]?.parts).toBe('Keep this part')
    expect(snapshot.items.some((item) => item.id === 'seed-ro-sediment')).toBe(false)
  })

  it('updates last service for each item logged on the same visit', async () => {
    const starter = starterData()
    await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)
    const visit = ['seed-ro-sediment', 'seed-ro-carbon', 'seed-ro-post']
    for (const itemId of visit) {
      await putLog({
        id: `log-${itemId}`,
        assetId: 'seed-ro',
        itemId,
        date: '2026-12-21',
        mileage: null,
        workDone: 'Replaced filters',
        parts: '',
        measurements: '',
        notes: '',
        cost: null,
        photoIds: [],
        createdAt: '2026-12-21T12:00:00.000Z',
      })
      await recomputeItemLastService(itemId)
    }
    const snapshot = await loadSnapshot()
    for (const itemId of visit) {
      expect(snapshot.items.find((item) => item.id === itemId)?.lastServiceDate).toBe('2026-12-21')
    }
    const untouched = snapshot.items.find((item) => item.id === 'seed-ro-membrane')
    expect(untouched?.lastServiceDate).toBeNull()
    expect(applyLastService(untouched!, snapshot.logs).lastServiceDate).toBeNull()
  })
})
