import { describe, expect, it } from 'vitest'
import { backupToRecords } from './backup'
import { ensureHierarchy, placeIdForSystem } from './hierarchy'
import { migrateAsset } from './migrate'

describe('asset hierarchy migration', () => {
  it('maps the starter systems onto Home, Car 1, and Car 2', () => {
    expect(placeIdForSystem({ id: 'seed-hvac', name: 'HVAC', type: 'house' })).toBe('place-home')
    expect(placeIdForSystem({ id: 'seed-model-3', name: 'Tesla Model 3', type: 'vehicle' })).toBe('place-car-1')
    expect(placeIdForSystem({ id: 'seed-model-y', name: 'Tesla Model Y', type: 'vehicle' })).toBe('place-car-2')
  })

  it('creates the five top-level assets and keeps existing systems', () => {
    const systems = [
      migrateAsset({ id: 'seed-hvac', name: 'HVAC', type: 'house', notes: 'keep me' }),
      migrateAsset({ id: 'seed-model-3', name: 'Tesla Model 3', type: 'vehicle', currentMileage: 12000 }),
    ]
    const result = ensureHierarchy([], systems)
    expect(result.places.map((place) => place.name)).toEqual(['Home', 'Car 1', 'Car 2', 'Shed', 'Yard'])
    expect(result.assets.find((asset) => asset.id === 'seed-hvac')?.placeId).toBe('place-home')
    expect(result.assets.find((asset) => asset.id === 'seed-hvac')?.notes).toBe('keep me')
    expect(result.assets.find((asset) => asset.id === 'seed-model-3')?.placeId).toBe('place-car-1')
    expect(result.assets.find((asset) => asset.id === 'seed-model-3')?.currentMileage).toBe(12000)
  })

  it('imports version 1 and version 2 backups into the hierarchy', () => {
    const v1 = backupToRecords({
      version: 1,
      exportedAt: '2026-12-21T00:00:00.000Z',
      assets: [{ id: 'seed-well', name: 'Private well', type: 'house', location: 'Lutz, FL', specs: '', notes: '', currentMileage: null, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }],
      items: [],
      logs: [],
      photos: [],
    })
    expect(v1.places).toHaveLength(5)
    expect(v1.assets[0]?.placeId).toBe('place-home')

    const v2 = backupToRecords({
      version: 2,
      exportedAt: '2026-12-21T00:00:00.000Z',
      assets: [{ id: 'custom', placeId: '', sortOrder: 2, name: 'Pool', type: 'pool', location: 'Yard', specs: '', fields: [], notes: 'salt', currentMileage: null, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }],
      items: [],
      logs: [],
      photos: [],
    })
    expect(v2.assets[0]?.placeId).toBe('place-home')
    expect(v2.assets[0]?.notes).toBe('salt')
    expect(v2.assets[0]?.sortOrder).toBe(2)
  })

  it('keeps items, logs, custom fields, and item order from a version 2 backup', () => {
    const records = backupToRecords({
      version: 2,
      exportedAt: '2026-12-21T00:00:00.000Z',
      categories: ['house', 'vehicle', 'pool'],
      assets: [{
        id: 'seed-hvac',
        name: 'HVAC',
        type: 'house',
        location: 'Lutz, FL',
        specs: '',
        fields: [{ id: 'f1', name: 'Filter size', value: '16x25x1' }],
        notes: 'keep',
        currentMileage: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }],
      items: [
        {
          id: 'second',
          assetId: 'seed-hvac',
          name: 'Coil clean',
          sortOrder: 1,
          timeIntervalValue: 12,
          timeIntervalMax: null,
          timeIntervalUnit: 'months',
          mileageInterval: null,
          baselineServiceDate: '2026-01-02',
          baselineServiceMileage: null,
          lastServiceDate: '2026-01-02',
          lastServiceMileage: null,
          parts: '',
          fields: [{ id: 'f2', name: 'MERV', value: '11' }],
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'first',
          assetId: 'seed-hvac',
          name: 'Air filter',
          sortOrder: 0,
          timeIntervalValue: 3,
          timeIntervalMax: null,
          timeIntervalUnit: 'months',
          mileageInterval: null,
          baselineServiceDate: null,
          baselineServiceMileage: null,
          lastServiceDate: null,
          lastServiceMileage: null,
          parts: '16x25x1',
          fields: [],
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      logs: [{
        id: 'log-1',
        assetId: 'seed-hvac',
        itemId: 'first',
        date: '2026-03-01',
        mileage: null,
        workDone: 'Changed filter',
        parts: '',
        measurements: '',
        notes: '',
        cost: 12,
        photoIds: ['photo-1'],
        createdAt: '2026-03-01T00:00:00.000Z',
      }],
      photos: [],
    })
    expect(records.categories).toContain('pool')
    expect(records.assets[0]?.fields[0]?.value).toBe('16x25x1')
    expect(records.items.find((item) => item.id === 'first')?.sortOrder).toBe(0)
    expect(records.items.find((item) => item.id === 'second')?.fields[0]?.value).toBe('11')
    expect(records.items.find((item) => item.id === 'second')?.baselineServiceDate).toBe('2026-01-02')
    expect(records.logs[0]?.photoIds).toEqual(['photo-1'])
    expect(records.logs[0]?.workDone).toBe('Changed filter')
  })
})
