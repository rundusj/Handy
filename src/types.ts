export const DATA_VERSION = 4

export type TimeUnit = 'days' | 'months' | 'years'

export type DueStatus = 'not_logged' | 'overdue' | 'due_soon' | 'upcoming'

export interface CustomField {
  id: string
  name: string
  value: string
}

export interface PartLine {
  id: string
  name: string
  partNumber: string
  quantity: number | null
}

export interface Place {
  id: string
  name: string
  sortOrder: number
  notes: string
  fields: CustomField[]
  createdAt: string
  updatedAt: string
}

export interface Asset {
  id: string
  placeId: string
  sortOrder: number
  name: string
  year: number | null
  type: string
  location: string
  specs: string
  fields: CustomField[]
  notes: string
  currentMileage: number | null
  createdAt: string
  updatedAt: string
}

export interface MaintenanceItem {
  id: string
  assetId: string
  name: string
  sortOrder: number
  timeIntervalValue: number | null
  timeIntervalMax: number | null
  timeIntervalUnit: TimeUnit | null
  mileageInterval: number | null
  baselineServiceDate: string | null
  baselineServiceMileage: number | null
  lastServiceDate: string | null
  lastServiceMileage: number | null
  parts: string
  partLines: PartLine[]
  fields: CustomField[]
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
  version: number
  exportedAt: string
  categories?: string[]
  places?: unknown[]
  assets: unknown[]
  items: unknown[]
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
  placeId: string | null
  assetId: string | null
  itemId: string | null
  itemIds: string[]
  date: string
  mileage: number | null
  workDone: string
  parts: string
  measurements: string
  notes: string
  cost: number | null
  ocrText: string
}

export interface LastService {
  date: string | null
  mileage: number | null
}
