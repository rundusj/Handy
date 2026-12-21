import type { Asset, MaintenanceItem } from '../types'
import { newId } from './dates'

export function emptyPlace(sortOrder = 0): import('../types').Place {
  const now = new Date().toISOString()
  return {
    id: newId(),
    name: '',
    sortOrder,
    notes: '',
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
    fields: [],
    notes: '',
    createdAt: now,
    updatedAt: now,
  }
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
    createdAt: now,
    updatedAt: now,
  }
}
