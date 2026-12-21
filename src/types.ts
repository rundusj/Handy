export type AssetType = 'house' | 'vehicle'

export type IntervalKind = 'time' | 'mileage'

export type TimeUnit = 'days' | 'months' | 'years'

export type DueStatus = 'overdue' | 'due_soon' | 'upcoming'

export interface Asset {
  id: string
  name: string
  type: AssetType
  location: string
  specs: string
  notes: string
  currentMileage: number | null
  createdAt: string
  updatedAt: string
}

export interface MaintenanceItem {
  id: string
  assetId: string
  name: string
  intervalKind: IntervalKind
  intervalValue: number
  intervalMax: number | null
  intervalUnit: TimeUnit | 'miles'
  lastServiceDate: string | null
  lastServiceMileage: number | null
  parts: string
  notes: string
  createdAt: string
  updatedAt: string
}

export interface ServiceLog {
  id: string
  assetId: string
  itemId: string | null
  date: string
  mileage: number | null
  workDone: string
  parts: string
  measurements: string
  notes: string
  cost: number | null
  photoIds: string[]
  createdAt: string
}

export interface PhotoRecord {
  id: string
  mimeType: string
  blob: Blob
  createdAt: string
}

export interface HandyBackup {
  version: 1
  exportedAt: string
  assets: Asset[]
  items: MaintenanceItem[]
  logs: ServiceLog[]
  photos: Array<{
    id: string
    mimeType: string
    createdAt: string
    dataBase64: string
  }>
}

export interface DueInfo {
  status: DueStatus
  dueDate: string | null
  dueMileage: number | null
  daysUntilDue: number | null
  milesRemaining: number | null
  neverLogged: boolean
  sortKey: number
  summary: string
}

export interface QuickAddDraft {
  assetId: string | null
  itemId: string | null
  date: string
  mileage: number | null
  workDone: string
  parts: string
  measurements: string
  notes: string
  cost: number | null
  ocrText: string
}
