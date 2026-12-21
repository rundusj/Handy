import { describe, expect, it } from 'vitest'
import { migrateAsset, migrateItem } from './migrate'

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
})
