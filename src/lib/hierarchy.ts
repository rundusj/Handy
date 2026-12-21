import type { Asset, DueStatus, MaintenanceItem, Place } from '../types'
import { getDueInfo } from './due'
import { normalizeFields } from './migrate'

const NOW = '2026-01-01T00:00:00.000Z'

export const STARTER_PLACES: Place[] = [
  place('place-home', 'Home', 0),
  place('place-car-1', 'Car 1', 1),
  place('place-car-2', 'Car 2', 2),
  place('place-shed', 'Shed', 3),
  place('place-yard', 'Yard', 4),
]

function place(id: string, name: string, sortOrder: number): Place {
  return { id, name, sortOrder, notes: '', fields: [], createdAt: NOW, updatedAt: NOW }
}

export function migratePlace(raw: unknown, index = 0): Place {
  const place = (raw ?? {}) as Partial<Place>
  return {
    id: String(place.id ?? `place-${index}`),
    name: String(place.name ?? 'Untitled asset'),
    sortOrder: place.sortOrder ?? index,
    notes: String(place.notes ?? ''),
    fields: normalizeFields(place.fields),
    createdAt: String(place.createdAt ?? new Date().toISOString()),
    updatedAt: String(place.updatedAt ?? new Date().toISOString()),
  }
}

export function placeIdForSystem(asset: Pick<Asset, 'id' | 'name' | 'type'>): string {
  const name = asset.name.toLowerCase()
  if (asset.id === 'seed-model-3' || name.includes('model 3')) return 'place-car-1'
  if (asset.id === 'seed-model-y' || name.includes('model y')) return 'place-car-2'
  if (asset.type === 'vehicle') return 'place-car-1'
  return 'place-home'
}

export function ensureHierarchy(
  places: Place[],
  assets: Asset[],
): { places: Place[]; assets: Asset[]; changed: boolean } {
  let changed = false
  let nextPlaces = places
  if (nextPlaces.length === 0 && assets.length > 0) {
    nextPlaces = STARTER_PLACES.map((entry) => ({ ...entry }))
    changed = true
  }
  const placeIds = new Set(nextPlaces.map((entry) => entry.id))
  const fallback = nextPlaces.find((entry) => entry.id === 'place-home')?.id ?? nextPlaces[0]?.id ?? ''
  const nextAssets = assets.map((asset, index) => {
    const placeId = asset.placeId && placeIds.has(asset.placeId) ? asset.placeId : placeIdForSystem(asset)
    const resolved = placeIds.has(placeId) ? placeId : fallback
    const sortOrder = asset.sortOrder ?? index
    if (resolved !== asset.placeId || sortOrder !== asset.sortOrder) changed = true
    return { ...asset, placeId: resolved, sortOrder }
  })
  return { places: nextPlaces, assets: nextAssets, changed }
}

export function prefillCarYears(assets: Asset[]): { assets: Asset[]; changed: boolean } {
  let changed = false
  const next = assets.map((asset) => {
    if (asset.year != null) return asset
    const name = asset.name.toLowerCase()
    const year =
      asset.id === 'seed-model-3' || (asset.placeId === 'place-car-1' && name.includes('model 3'))
        ? 2022
        : asset.id === 'seed-model-y' || (asset.placeId === 'place-car-2' && name.includes('model y'))
          ? 2021
          : null
    if (year == null) return asset
    changed = true
    return { ...asset, year }
  })
  return { assets: next, changed }
}

export function systemTitle(asset: Pick<Asset, 'name' | 'year'>): string {
  return asset.year ? `${asset.year} ${asset.name}` : asset.name
}

export function countDue(
  items: MaintenanceItem[],
  systems: Asset[],
  today: string,
): { overdue: number; dueSoon: number } {
  const systemMap = new Map(systems.map((system) => [system.id, system]))
  let overdue = 0
  let dueSoon = 0
  for (const item of items) {
    const status: DueStatus = getDueInfo(item, systemMap.get(item.assetId), today).status
    if (status === 'overdue') overdue += 1
    if (status === 'due_soon') dueSoon += 1
  }
  return { overdue, dueSoon }
}
