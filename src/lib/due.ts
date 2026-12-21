import type { Asset, DueInfo, DueStatus, MaintenanceItem } from '../types'
import { addInterval, daysBetween } from './dates'

export const DUE_SOON_DAYS = 14
export const DUE_SOON_MILES = 500

const STATUS_RANK: Record<DueStatus, number> = {
  overdue: 0,
  due_soon: 1,
  upcoming: 2,
  not_logged: 3,
}

function timeLabel(item: MaintenanceItem): string | null {
  if (item.timeIntervalValue == null || !item.timeIntervalUnit) return null
  const unit = item.timeIntervalUnit
  if (item.timeIntervalMax && item.timeIntervalMax !== item.timeIntervalValue) {
    return `every ${item.timeIntervalValue}–${item.timeIntervalMax} ${unit}`
  }
  const plural = item.timeIntervalValue === 1 ? unit.replace(/s$/, '') : unit
  return `every ${item.timeIntervalValue} ${plural}`
}

function mileageLabel(item: MaintenanceItem): string | null {
  if (item.mileageInterval == null) return null
  return `every ${item.mileageInterval.toLocaleString()} miles`
}

export function formatInterval(item: MaintenanceItem): string {
  return [timeLabel(item), mileageLabel(item)].filter(Boolean).join(' or ') || 'No interval set'
}

function notLogged(): DueInfo {
  return {
    status: 'not_logged',
    dueDate: null,
    dueMileage: null,
    daysUntilDue: null,
    milesRemaining: null,
    neverLogged: true,
    sortKey: 0,
    summary: 'Not logged yet',
  }
}

function timeDue(item: MaintenanceItem, today: string): DueInfo | null {
  if (item.timeIntervalValue == null || !item.timeIntervalUnit || !item.lastServiceDate) return null
  const windowStart = addInterval(item.lastServiceDate, item.timeIntervalValue, item.timeIntervalUnit)
  const deadlineValue = item.timeIntervalMax ?? item.timeIntervalValue
  const dueDate = addInterval(item.lastServiceDate, deadlineValue, item.timeIntervalUnit)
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

function mileageDue(item: MaintenanceItem, asset: Asset | undefined): DueInfo | null {
  if (item.mileageInterval == null || item.lastServiceMileage == null) return null
  const dueMileage = item.lastServiceMileage + item.mileageInterval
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

function pickSooner(a: DueInfo, b: DueInfo): DueInfo {
  if (STATUS_RANK[a.status] !== STATUS_RANK[b.status]) {
    return STATUS_RANK[a.status] < STATUS_RANK[b.status] ? a : b
  }
  return a.sortKey <= b.sortKey ? a : b
}

export function getDueInfo(
  item: MaintenanceItem,
  asset: Asset | undefined,
  today: string,
): DueInfo {
  const time = timeDue(item, today)
  const miles = mileageDue(item, asset)
  if (time && miles) {
    const chosen = pickSooner(time, miles)
    return {
      ...chosen,
      dueDate: time.dueDate,
      dueMileage: miles.dueMileage,
      daysUntilDue: time.daysUntilDue,
      milesRemaining: miles.milesRemaining,
      summary: `${chosen.summary} · ${formatInterval(item)}`,
    }
  }
  if (time) return time
  if (miles) return miles
  return notLogged()
}

export function compareDue(a: DueInfo, b: DueInfo): number {
  return a.sortKey - b.sortKey
}
