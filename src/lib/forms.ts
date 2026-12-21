import type { Asset, MaintenanceItem, PartLine } from '../types'
import { newId } from './dates'

export function emptyPlace(sortOrder = 0): import('../types').Place {
  const now = new Date().toISOString()
  return {
    id: newId(),
    name: '',
    sortOrder,
    notes: '',
    fields: [],
    createdAt: now,
    updatedAt: now,
  }
}

export function emptyAsset(placeId = ''): Asset {
  const now = new Date().toISOString()
  return {
    id: newId(),
    placeId,
    sortOrder: 0,
    name: '',
    year: null,
    type: 'house',
    location: 'Lutz, FL',
    specs: '',
    fields: [],
    notes: '',
    currentMileage: null,
    createdAt: now,
    updatedAt: now,
  }
}

export function emptyItem(assetId: string, sortOrder = 0): MaintenanceItem {
  const now = new Date().toISOString()
  return {
    id: newId(),
    assetId,
    name: '',
    sortOrder,
    timeIntervalValue: 6,
    timeIntervalMax: null,
    timeIntervalUnit: 'months',
    mileageInterval: null,
    baselineServiceDate: null,
    baselineServiceMileage: null,
    lastServiceDate: null,
    lastServiceMileage: null,
    parts: '',
    partLines: [],
    fields: [],
    notes: '',
    createdAt: now,
    updatedAt: now,
  }
}

export function emptyPart(): PartLine {
  return { id: newId(), name: '', partNumber: '', quantity: 1 }
}

export function duplicateItem(item: MaintenanceItem, assetId: string, sortOrder: number): MaintenanceItem {
  const now = new Date().toISOString()
  return {
    ...item,
    id: newId(),
    assetId,
    sortOrder,
    baselineServiceDate: null,
    baselineServiceMileage: null,
    lastServiceDate: null,
    lastServiceMileage: null,
    fields: item.fields.map((field) => ({ ...field, id: newId() })),
    partLines: (item.partLines ?? []).map((part) => ({ ...part, id: newId() })),
    createdAt: now,
    updatedAt: now,
  }
}

export function duplicateSystem(
  system: Asset,
  items: MaintenanceItem[],
  placeId: string,
  sortOrder: number,
): { system: Asset; items: MaintenanceItem[] } {
  const now = new Date().toISOString()
  const nextSystem: Asset = {
    ...system,
    id: newId(),
    placeId,
    sortOrder,
    name: `${system.name} copy`,
    fields: system.fields.map((field) => ({ ...field, id: newId() })),
    createdAt: now,
    updatedAt: now,
  }
  const nextItems = items
    .filter((item) => item.assetId === system.id)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item, index) => duplicateItem(item, nextSystem.id, index))
  return { system: nextSystem, items: nextItems }
}
