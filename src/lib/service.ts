import type { LastService, MaintenanceItem, ServiceLog } from '../types'

interface ServicePoint {
  date: string | null
  mileage: number | null
}

function hasService(point: ServicePoint): boolean {
  return point.date != null || point.mileage != null
}

export function compareServiceNewestFirst(a: ServicePoint, b: ServicePoint): number {
  if (a.date && b.date) {
    const dateCmp = b.date.localeCompare(a.date)
    if (dateCmp !== 0) return dateCmp
  } else if (a.date && !b.date) {
    return -1
  } else if (!a.date && b.date) {
    return 1
  }
  const mileageCmp = (b.mileage ?? -1) - (a.mileage ?? -1)
  if (mileageCmp !== 0) return mileageCmp
  return 0
}

export function compareLogsNewestFirst(a: ServiceLog, b: ServiceLog): number {
  const pointCmp = compareServiceNewestFirst(
    { date: a.date, mileage: a.mileage },
    { date: b.date, mileage: b.mileage },
  )
  if (pointCmp !== 0) return pointCmp
  return b.createdAt.localeCompare(a.createdAt)
}

export function latestLogForItem(logs: ServiceLog[], itemId: string): ServiceLog | null {
  const related = logs.filter((log) => log.itemId === itemId)
  if (related.length === 0) return null
  return [...related].sort(compareLogsNewestFirst)[0] ?? null
}

export function baselineOf(item: MaintenanceItem): LastService {
  return {
    date: item.baselineServiceDate ?? null,
    mileage: item.baselineServiceMileage ?? null,
  }
}

export function effectiveLastService(item: MaintenanceItem, logs: ServiceLog[]): LastService {
  const candidates: ServicePoint[] = []
  const baseline = baselineOf(item)
  if (hasService(baseline)) candidates.push(baseline)
  for (const log of logs) {
    if (log.itemId === item.id) candidates.push({ date: log.date, mileage: log.mileage })
  }
  if (candidates.length === 0) return { date: null, mileage: null }
  const newest = [...candidates].sort(compareServiceNewestFirst)[0]
  return { date: newest?.date ?? null, mileage: newest?.mileage ?? null }
}

export function applyLastService(item: MaintenanceItem, logs: ServiceLog[]): MaintenanceItem {
  const last = effectiveLastService(item, logs)
  return {
    ...item,
    lastServiceDate: last.date,
    lastServiceMileage: last.mileage,
  }
}

export function withBaseline(
  item: MaintenanceItem,
  baseline: LastService,
  logs: ServiceLog[],
): MaintenanceItem {
  return applyLastService(
    {
      ...item,
      baselineServiceDate: baseline.date,
      baselineServiceMileage: baseline.mileage,
    },
    logs,
  )
}
