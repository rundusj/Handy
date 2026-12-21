import { describe, expect, it } from 'vitest'
import type { Asset, MaintenanceItem } from '../types'
import { addInterval } from './dates'
import { getDueInfo } from './due'

function item(overrides: Partial<MaintenanceItem> = {}): MaintenanceItem {
  return {
    id: 'item-1',
    assetId: 'asset-1',
    name: 'Air filter',
    sortOrder: 0,
    timeIntervalValue: 30,
    timeIntervalMax: null,
    timeIntervalUnit: 'days',
    mileageInterval: null,
    baselineServiceDate: '2026-01-01',
    baselineServiceMileage: null,
    lastServiceDate: '2026-01-01',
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

function vehicle(overrides: Partial<Asset> = {}): Asset {
  return {
    id: 'asset-1',
    placeId: 'place-car-1',
    sortOrder: 0,
    name: 'Tesla Model 3',
    year: 2022,
    type: 'vehicle',
    location: 'Lutz, FL',
    specs: '',
    fields: [],
    notes: '',
    currentMileage: 20_000,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('time-based due status', () => {
  it('marks an item overdue after the interval', () => {
    const info = getDueInfo(item(), undefined, '2026-02-15')
    expect(info.status).toBe('overdue')
    expect(info.dueDate).toBe('2026-01-31')
    expect(info.daysUntilDue).toBe(-15)
  })

  it('marks an item due soon within 14 days', () => {
    const info = getDueInfo(item(), undefined, '2026-01-20')
    expect(info.status).toBe('due_soon')
    expect(info.dueDate).toBe('2026-01-31')
    expect(info.daysUntilDue).toBe(11)
  })

  it('marks an item upcoming when more than 14 days remain', () => {
    const info = getDueInfo(item(), undefined, '2026-01-10')
    expect(info.status).toBe('upcoming')
    expect(info.daysUntilDue).toBe(21)
  })

  it('treats a due-today item as due soon', () => {
    const info = getDueInfo(item(), undefined, '2026-01-31')
    expect(info.status).toBe('due_soon')
    expect(info.daysUntilDue).toBe(0)
  })

  it('supports month intervals', () => {
    const info = getDueInfo(
      item({ timeIntervalValue: 1, timeIntervalUnit: 'months', lastServiceDate: '2026-01-15' }),
      undefined,
      '2026-02-20',
    )
    expect(info.status).toBe('overdue')
    expect(info.dueDate).toBe('2026-02-15')
  })

  it('supports year intervals that are still upcoming', () => {
    const info = getDueInfo(
      item({ timeIntervalValue: 1, timeIntervalUnit: 'years', lastServiceDate: '2026-06-01' }),
      undefined,
      '2026-12-21',
    )
    expect(info.status).toBe('upcoming')
    expect(info.dueDate).toBe('2027-06-01')
  })

  it('marks a year interval due soon within 14 days', () => {
    const info = getDueInfo(
      item({ timeIntervalValue: 1, timeIntervalUnit: 'years', lastServiceDate: '2025-12-28' }),
      undefined,
      '2026-12-21',
    )
    expect(info.status).toBe('due_soon')
    expect(info.dueDate).toBe('2026-12-28')
    expect(info.daysUntilDue).toBe(7)
  })

  it('uses the end of a range as the deadline and the start as due soon', () => {
    const filter = item({
      timeIntervalValue: 1,
      timeIntervalMax: 3,
      timeIntervalUnit: 'months',
      lastServiceDate: '2026-01-01',
    })
    expect(getDueInfo(filter, undefined, '2026-01-15').status).toBe('upcoming')
    expect(getDueInfo(filter, undefined, '2026-02-01').status).toBe('due_soon')
    expect(getDueInfo(filter, undefined, '2026-04-02').status).toBe('overdue')
    expect(getDueInfo(filter, undefined, '2026-04-02').dueDate).toBe('2026-04-01')
  })

  it('treats a never-logged time item as not logged yet', () => {
    const info = getDueInfo(item({ lastServiceDate: null, baselineServiceDate: null }), undefined, '2026-12-21')
    expect(info.status).toBe('not_logged')
    expect(info.neverLogged).toBe(true)
  })
})

describe('mileage-based due status', () => {
  const mileageItem = item({
    timeIntervalValue: null,
    timeIntervalUnit: null,
    mileageInterval: 5000,
    lastServiceDate: '2026-01-01',
    lastServiceMileage: 10_000,
  })

  it('marks an item overdue when current mileage is past due', () => {
    const info = getDueInfo(mileageItem, vehicle({ currentMileage: 15_200 }), '2026-12-21')
    expect(info.status).toBe('overdue')
    expect(info.dueMileage).toBe(15_000)
    expect(info.milesRemaining).toBe(-200)
  })

  it('marks an item due soon within 500 miles', () => {
    const info = getDueInfo(mileageItem, vehicle({ currentMileage: 14_600 }), '2026-12-21')
    expect(info.status).toBe('due_soon')
    expect(info.milesRemaining).toBe(400)
  })

  it('marks an item upcoming when more than 500 miles remain', () => {
    const info = getDueInfo(mileageItem, vehicle({ currentMileage: 12_000 }), '2026-12-21')
    expect(info.status).toBe('upcoming')
    expect(info.milesRemaining).toBe(3000)
  })

  it('treats reaching the due mileage as overdue', () => {
    const info = getDueInfo(mileageItem, vehicle({ currentMileage: 15_000 }), '2026-12-21')
    expect(info.status).toBe('overdue')
    expect(info.milesRemaining).toBe(0)
  })

  it('treats a never-logged mileage item as not logged yet', () => {
    const info = getDueInfo(
      { ...mileageItem, lastServiceMileage: null },
      vehicle(),
      '2026-12-21',
    )
    expect(info.status).toBe('not_logged')
    expect(info.neverLogged).toBe(true)
  })
})

describe('combined time and mileage intervals', () => {
  const both = item({
    timeIntervalValue: 12,
    timeIntervalUnit: 'months',
    mileageInterval: 5000,
    lastServiceDate: '2026-01-01',
    lastServiceMileage: 10_000,
  })

  it('uses mileage when that limit is reached first', () => {
    const info = getDueInfo(both, vehicle({ currentMileage: 15_100 }), '2026-03-01')
    expect(info.status).toBe('overdue')
    expect(info.milesRemaining).toBe(-100)
  })

  it('uses time when that limit is reached first', () => {
    const info = getDueInfo(both, vehicle({ currentMileage: 11_000 }), '2027-01-10')
    expect(info.status).toBe('overdue')
    expect(info.dueDate).toBe('2027-01-01')
  })

  it('is due soon when either interval is inside its soon window', () => {
    const info = getDueInfo(both, vehicle({ currentMileage: 14_700 }), '2026-03-01')
    expect(info.status).toBe('due_soon')
    expect(info.milesRemaining).toBe(300)
  })
})

describe('month and year clamping', () => {
  it('clamps Jan 31 plus one month to the last day of February', () => {
    expect(addInterval('2026-01-31', 1, 'months')).toBe('2026-02-28')
    expect(addInterval('2024-01-31', 1, 'months')).toBe('2024-02-29')
  })

  it('clamps Feb 29 plus one year to Feb 28 in a non-leap year', () => {
    expect(addInterval('2024-02-29', 1, 'years')).toBe('2025-02-28')
  })
})
