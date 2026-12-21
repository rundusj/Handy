import { describe, expect, it } from 'vitest'
import type { MaintenanceItem, ServiceLog } from '../types'
import { backupToRecords } from './backup'
import { applyLastService, effectiveLastService, latestLogForItem } from './service'

function item(overrides: Partial<MaintenanceItem> = {}): MaintenanceItem {
  return {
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
    lastServiceDate: null,
    lastServiceMileage: null,
    parts: '',
    partLines: [],
    fields: [],
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function log(overrides: Partial<ServiceLog>): ServiceLog {
  return {
    id: 'log',
    assetId: 'asset-1',
    itemId: 'item-1',
    date: '2026-01-01',
    mileage: null,
    workDone: 'Service',
    parts: '',
    measurements: '',
    notes: '',
    cost: null,
    photoIds: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('last service derivation', () => {
  it('uses the newest log date, then the higher mileage', () => {
    const logs = [
      log({ id: 'old', date: '2026-01-01', mileage: 12_000 }),
      log({ id: 'same-day-low', date: '2026-03-01', mileage: 14_000 }),
      log({ id: 'same-day-high', date: '2026-03-01', mileage: 14_200 }),
      log({ id: 'backdated', date: '2025-12-01', mileage: 11_000 }),
    ]
    expect(latestLogForItem(logs, 'item-1')?.id).toBe('same-day-high')
    expect(effectiveLastService(item(), logs)).toEqual({ date: '2026-03-01', mileage: 14_200 })
  })

  it('keeps a baseline when there is no log', () => {
    const baseline = item({
      baselineServiceDate: '2025-06-15',
      baselineServiceMileage: 18_000,
    })
    expect(effectiveLastService(baseline, [])).toEqual({ date: '2025-06-15', mileage: 18_000 })
  })

  it('keeps a newer baseline when a log is backdated', () => {
    const baseline = item({ baselineServiceDate: '2026-06-01', baselineServiceMileage: 20_000 })
    const logs = [log({ id: 'older', date: '2026-02-01', mileage: 18_000 })]
    expect(effectiveLastService(baseline, logs)).toEqual({ date: '2026-06-01', mileage: 20_000 })
  })

  it('uses a newer log over an older baseline', () => {
    const baseline = item({ baselineServiceDate: '2025-06-15', baselineServiceMileage: 12_000 })
    const logs = [log({ id: 'newer', date: '2026-06-01', mileage: 20_000 })]
    expect(effectiveLastService(baseline, logs)).toEqual({ date: '2026-06-01', mileage: 20_000 })
  })

  it('falls back to the next newest log after the latest log is removed', () => {
    const baseline = item({ baselineServiceDate: '2025-01-01' })
    const remaining = [log({ id: 'older', date: '2026-02-01', mileage: 18_000 })]
    expect(effectiveLastService(baseline, remaining)).toEqual({ date: '2026-02-01', mileage: 18_000 })
  })

  it('falls back to the baseline when the last log is deleted', () => {
    const baseline = item({
      baselineServiceDate: '2025-06-15',
      baselineServiceMileage: 18_000,
    })
    expect(effectiveLastService(baseline, [])).toEqual({ date: '2025-06-15', mileage: 18_000 })
  })

  it('clears last service when neither a log nor a baseline remains', () => {
    expect(effectiveLastService(item(), [])).toEqual({ date: null, mileage: null })
  })

  it('does not let applyLastService erase a stored baseline', () => {
    const stored = item({
      baselineServiceDate: '2025-06-15',
      lastServiceDate: '2025-06-15',
    })
    expect(applyLastService(stored, []).baselineServiceDate).toBe('2025-06-15')
    expect(applyLastService(stored, []).lastServiceDate).toBe('2025-06-15')
  })
})

describe('version 1 import', () => {
  it('preserves last-service values when the backup has no logs', () => {
    const records = backupToRecords({
      version: 1,
      exportedAt: '2026-12-21T00:00:00.000Z',
      assets: [
        {
          id: 'asset-1',
          name: 'HVAC',
          type: 'house',
          location: 'Lutz, FL',
          specs: '',
          notes: '',
          currentMileage: null,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      items: [
        {
          id: 'item-1',
          assetId: 'asset-1',
          name: 'Air filter',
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
    expect(records.items[0]?.baselineServiceDate).toBe('2025-06-15')
    expect(records.items[0]?.lastServiceDate).toBe('2025-06-15')
    expect(records.items[0]?.baselineServiceMileage).toBe(0)
  })

  it('does not turn a logged last-service date into a baseline on reload', () => {
    const logged = backupToRecords({
      version: 2,
      exportedAt: '2026-12-21T00:00:00.000Z',
      assets: [],
      items: [
        {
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
        },
      ],
      logs: [
        {
          id: 'log-1',
          assetId: 'asset-1',
          itemId: 'item-1',
          date: '2026-12-21',
          mileage: null,
          workDone: 'Changed filter',
          parts: '',
          measurements: '',
          notes: '',
          cost: null,
          photoIds: [],
          createdAt: '2026-12-21T00:00:00.000Z',
        },
      ],
      photos: [],
    })
    expect(logged.items[0]?.baselineServiceDate).toBeNull()
    expect(logged.items[0]?.lastServiceDate).toBe('2026-12-21')

    const afterDelete = backupToRecords({
      version: 2,
      exportedAt: '2026-12-21T00:00:00.000Z',
      assets: [],
      items: logged.items,
      logs: [],
      photos: [],
    })
    expect(afterDelete.items[0]?.baselineServiceDate).toBeNull()
    expect(afterDelete.items[0]?.lastServiceDate).toBeNull()
  })
})
