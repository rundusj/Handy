import { describe, expect, it } from 'vitest'
import type { ServiceLog } from '../types'
import { deriveLastService, latestLogForItem } from './service'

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
    expect(deriveLastService(logs, 'item-1')).toEqual({ date: '2026-03-01', mileage: 14_200 })
  })

  it('clears last service when no logs remain', () => {
    expect(deriveLastService([], 'item-1')).toEqual({ date: null, mileage: null })
  })

  it('ignores a backdated log when a newer log exists', () => {
    const logs = [
      log({ id: 'newer', date: '2026-06-01', mileage: 20_000 }),
      log({ id: 'older', date: '2026-02-01', mileage: 18_000 }),
    ]
    expect(deriveLastService(logs, 'item-1')).toEqual({ date: '2026-06-01', mileage: 20_000 })
  })
})
