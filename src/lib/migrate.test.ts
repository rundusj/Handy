import { describe, expect, it } from 'vitest'
import { getDueInfo } from './due'
import { migrateAsset, migrateItem } from './migrate'
import { applyLastService } from './service'

describe('backup and record migration', () => {
  it('migrates a version 1 time-based item', () => {
    const item = migrateItem({
      id: 'item-1',
      assetId: 'asset-1',
      name: 'Air filter',
      intervalKind: 'time',
      intervalValue: 1,
      intervalMax: 3,
      intervalUnit: 'months',
      lastServiceDate: null,
      lastServiceMileage: null,
      parts: '',
      notes: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })
    expect(item.timeIntervalValue).toBe(1)
    expect(item.timeIntervalMax).toBe(3)
    expect(item.timeIntervalUnit).toBe('months')
    expect(item.mileageInterval).toBeNull()
    expect(item.fields).toEqual([])
  })

  it('migrates a version 1 mileage item and asset defaults', () => {
    const item = migrateItem({
      id: 'item-2',
      assetId: 'asset-1',
      name: 'Tire rotation',
      intervalKind: 'mileage',
      intervalValue: 7500,
      intervalUnit: 'miles',
    })
    expect(item.mileageInterval).toBe(7500)
    expect(item.timeIntervalValue).toBeNull()

    const asset = migrateAsset({
      id: 'asset-1',
      name: 'Model 3',
      type: 'vehicle',
      location: 'Lutz, FL',
      specs: 'AWD',
      notes: '',
    })
    expect(asset.fields).toEqual([])
    expect(asset.specs).toBe('AWD')
  })

  it('keeps an explicit null baseline after a log date was stored as last service', () => {
    const stored = {
      id: 'item-1',
      assetId: 'asset-1',
      name: 'Air filter',
      sortOrder: 0,
      timeIntervalValue: 3,
      timeIntervalMax: null,
      timeIntervalUnit: 'months',
      mileageInterval: null,
      baselineServiceDate: null,
      baselineServiceMileage: null,
      lastServiceDate: '2026-12-21',
      lastServiceMileage: null,
      parts: '',
      fields: [],
      notes: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    const reloaded = applyLastService(migrateItem(stored), [])
    expect(reloaded.baselineServiceDate).toBeNull()
    expect(reloaded.lastServiceDate).toBeNull()
    expect(getDueInfo(reloaded, undefined, '2026-12-21').status).toBe('not_logged')
  })
})
