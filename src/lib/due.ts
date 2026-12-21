import type { Asset, DueInfo, DueStatus, MaintenanceItem } from '../types'
import { addInterval, daysBetween } from './dates'

export const DUE_SOON_DAYS = 14
export const DUE_SOON_MILES = 500

function intervalLabel(item: MaintenanceItem): string {
  if (item.intervalKind === 'mileage') {
    return `every ${item.intervalValue.toLocaleString()} miles`
  }
  const unit = item.intervalUnit === 'miles' ? 'months' : item.intervalUnit
  if (item.intervalMax && item.intervalMax !== item.intervalValue) {
    return `every ${item.intervalValue}–${item.intervalMax} ${unit}`
  }
  const plural = item.intervalValue === 1 ? unit.replace(/s$/, '') : unit
  return `every ${item.intervalValue} ${plural}`
}

export function getDueInfo(
  item: MaintenanceItem,
  asset: Asset | undefined,
  today: string,
): DueInfo {
  if (item.intervalKind === 'mileage') {
    return mileageDue(item, asset)
  }
  return timeDue(item, today)
}

function timeDue(item: MaintenanceItem, today: string): DueInfo {
  const unit = item.intervalUnit === 'miles' ? 'months' : item.intervalUnit
  if (!item.lastServiceDate) {
    return {
      status: 'overdue',
      dueDate: null,
      dueMileage: null,
      daysUntilDue: null,
      milesRemaining: null,
      neverLogged: true,
      sortKey: -1_000_000,
      summary: `Never logged · ${intervalLabel(item)}`,
    }
  }

  const windowStart = addInterval(item.lastServiceDate, item.intervalValue, unit)
  const deadlineValue = item.intervalMax ?? item.intervalValue
  const dueDate = addInterval(item.lastServiceDate, deadlineValue, unit)
  const daysUntilDue = daysBetween(today, dueDate)
  const daysUntilWindow = daysBetween(today, windowStart)

  let status: DueStatus
  if (daysUntilDue < 0) status = 'overdue'
  else if (daysUntilWindow <= 0 || daysUntilDue <= DUE_SOON_DAYS) status = 'due_soon'
  else status = 'upcoming'

  const summary =
    status === 'overdue'
      ? `${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) === 1 ? '' : 's'} overdue`
      : daysUntilDue === 0
        ? 'Due today'
        : `Due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}`

  return {
    status,
    dueDate,
    dueMileage: null,
    daysUntilDue,
    milesRemaining: null,
    neverLogged: false,
    sortKey: daysUntilDue,
    summary,
  }
}

function mileageDue(item: MaintenanceItem, asset: Asset | undefined): DueInfo {
  if (item.lastServiceMileage == null) {
    return {
      status: 'overdue',
      dueDate: null,
      dueMileage: null,
      daysUntilDue: null,
      milesRemaining: null,
      neverLogged: true,
      sortKey: -1_000_000,
      summary: `Never logged · ${intervalLabel(item)}`,
    }
  }

  const dueMileage = item.lastServiceMileage + item.intervalValue
  const current = asset?.currentMileage ?? null
  if (current == null) {
    return {
      status: 'upcoming',
      dueDate: null,
      dueMileage,
      daysUntilDue: null,
      milesRemaining: null,
      neverLogged: false,
      sortKey: 1_000_000,
      summary: `Due at ${dueMileage.toLocaleString()} mi · set current mileage`,
    }
  }

  const milesRemaining = dueMileage - current
  let status: DueStatus
  if (milesRemaining <= 0) status = 'overdue'
  else if (milesRemaining <= DUE_SOON_MILES) status = 'due_soon'
  else status = 'upcoming'

  const summary =
    status === 'overdue'
      ? `${Math.abs(milesRemaining).toLocaleString()} miles overdue`
      : `${milesRemaining.toLocaleString()} miles remaining`

  return {
    status,
    dueDate: null,
    dueMileage,
    daysUntilDue: null,
    milesRemaining,
    neverLogged: false,
    sortKey: milesRemaining,
    summary,
  }
}

export function compareDue(a: DueInfo, b: DueInfo): number {
  if (a.neverLogged !== b.neverLogged) return a.neverLogged ? -1 : 1
  return a.sortKey - b.sortKey
}

export function formatInterval(item: MaintenanceItem): string {
  return intervalLabel(item)
}
