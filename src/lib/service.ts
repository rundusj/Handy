import type { LastService, MaintenanceItem, ServiceLog } from '../types'

export function compareLogsNewestFirst(a: ServiceLog, b: ServiceLog): number {
  const dateCmp = b.date.localeCompare(a.date)
  if (dateCmp !== 0) return dateCmp
  const mileageCmp = (b.mileage ?? -1) - (a.mileage ?? -1)
  if (mileageCmp !== 0) return mileageCmp
  return b.createdAt.localeCompare(a.createdAt)
}

export function latestLogForItem(logs: ServiceLog[], itemId: string): ServiceLog | null {
  const related = logs.filter((log) => log.itemId === itemId)
  if (related.length === 0) return null
  return [...related].sort(compareLogsNewestFirst)[0] ?? null
}

export function deriveLastService(logs: ServiceLog[], itemId: string): LastService {
  const latest = latestLogForItem(logs, itemId)
  if (!latest) return { date: null, mileage: null }
  return { date: latest.date, mileage: latest.mileage }
}

export function applyLastService(item: MaintenanceItem, logs: ServiceLog[]): MaintenanceItem {
  const last = deriveLastService(logs, item.id)
  return {
    ...item,
    lastServiceDate: last.date,
    lastServiceMileage: last.mileage,
  }
}
