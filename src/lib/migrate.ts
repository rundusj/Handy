import {
  DATA_VERSION,
  type Asset,
  type CustomField,
  type MaintenanceItem,
  type PartLine,
  type TimeUnit,
} from '../types'
import { newId } from './dates'

export const DEFAULT_CATEGORIES = ['house', 'vehicle']

type LegacyItem = Partial<MaintenanceItem> & {
  intervalKind?: 'time' | 'mileage'
  intervalValue?: number
  intervalMax?: number | null
  intervalUnit?: TimeUnit | 'miles'
}

export function normalizeFields(fields: unknown): CustomField[] {
  if (!Array.isArray(fields)) return []
  return fields
    .map((field) => {
      const row = field as Partial<CustomField>
      return {
        id: row.id || newId(),
        name: String(row.name ?? ''),
        value: String(row.value ?? ''),
      }
    })
    .filter((field) => field.name || field.value)
}

export function migrateAsset(raw: unknown): Asset {
  const asset = (raw ?? {}) as Partial<Asset>
  return {
    id: String(asset.id ?? newId()),
    placeId: String(asset.placeId ?? ''),
    sortOrder: asset.sortOrder ?? 0,
    name: String(asset.name ?? 'Untitled asset'),
    year: typeof asset.year === 'number' ? asset.year : null,
    type: String(asset.type ?? 'house'),
    location: String(asset.location ?? ''),
    specs: String(asset.specs ?? ''),
    fields: normalizeFields(asset.fields),
    notes: String(asset.notes ?? ''),
    currentMileage: asset.currentMileage ?? null,
    createdAt: String(asset.createdAt ?? new Date().toISOString()),
    updatedAt: String(asset.updatedAt ?? new Date().toISOString()),
  }
}

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key)
}

export function migrateItem(raw: unknown, index = 0): MaintenanceItem {
  const item = (raw ?? {}) as LegacyItem & {
    baselineServiceDate?: string | null
    baselineServiceMileage?: number | null
  }
  const legacyKind = item.intervalKind
  const hasNewIntervals =
    item.timeIntervalValue != null || item.mileageInterval != null || item.timeIntervalUnit != null

  let timeIntervalValue = item.timeIntervalValue ?? null
  let timeIntervalMax = item.timeIntervalMax ?? null
  let timeIntervalUnit = item.timeIntervalUnit ?? null
  let mileageInterval = item.mileageInterval ?? null

  if (!hasNewIntervals && legacyKind === 'mileage') {
    mileageInterval = item.intervalValue ?? null
  } else if (!hasNewIntervals) {
    timeIntervalValue = item.intervalValue ?? 6
    timeIntervalMax = item.intervalMax ?? null
    timeIntervalUnit = item.intervalUnit === 'miles' ? 'months' : (item.intervalUnit ?? 'months')
  }

  return {
    id: String(item.id ?? newId()),
    assetId: String(item.assetId ?? ''),
    name: String(item.name ?? 'Untitled item'),
    sortOrder: item.sortOrder ?? index,
    timeIntervalValue,
    timeIntervalMax,
    timeIntervalUnit,
    mileageInterval,
    baselineServiceDate: hasOwn(item, 'baselineServiceDate')
      ? (item.baselineServiceDate ?? null)
      : (item.lastServiceDate ?? null),
    baselineServiceMileage: hasOwn(item, 'baselineServiceMileage')
      ? (item.baselineServiceMileage ?? null)
      : (item.lastServiceMileage ?? null),
    lastServiceDate: item.lastServiceDate ?? item.baselineServiceDate ?? null,
    lastServiceMileage: item.lastServiceMileage ?? item.baselineServiceMileage ?? null,
    parts: String(item.parts ?? ''),
    partLines: normalizePartLines(item.partLines, String(item.parts ?? '')),
    fields: normalizeFields(item.fields),
    notes: String(item.notes ?? ''),
    createdAt: String(item.createdAt ?? new Date().toISOString()),
    updatedAt: String(item.updatedAt ?? new Date().toISOString()),
  }
}

export function normalizePartLines(raw: unknown, legacyParts: string): PartLine[] {
  if (Array.isArray(raw)) {
    return raw.map((entry) => {
      const row = (entry ?? {}) as Partial<PartLine>
      return {
        id: row.id || newId(),
        name: String(row.name ?? ''),
        partNumber: String(row.partNumber ?? ''),
        quantity: typeof row.quantity === 'number' ? row.quantity : null,
      }
    })
  }
  const name = legacyParts.trim()
  if (!name) return []
  return [{ id: newId(), name, partNumber: '', quantity: null }]
}

export function migrateCategories(raw: unknown, assets: Asset[]): string[] {
  const fromAssets = assets.map((asset) => asset.type).filter(Boolean)
  const incoming = Array.isArray(raw) ? raw.map(String) : []
  return [...new Set([...DEFAULT_CATEGORIES, ...incoming, ...fromAssets])]
}

export function assertSupportedBackupVersion(version: unknown): number {
  const value = Number(version)
  if (value === 1 || value === 2 || value === 3 || value === DATA_VERSION) return value
  throw new Error('This file is not a Handy backup Handy can read.')
}
