import type { Asset, MaintenanceItem } from '../types'
import { newId } from './dates'

export function emptyAsset(): Asset {
  const now = new Date().toISOString()
  return {
    id: newId(),
    name: '',
    type: 'house',
    location: 'Lutz, FL',
    specs: '',
    notes: '',
    currentMileage: null,
    createdAt: now,
    updatedAt: now,
  }
}

export function emptyItem(assetId: string): MaintenanceItem {
  const now = new Date().toISOString()
  return {
    id: newId(),
    assetId,
    name: '',
    intervalKind: 'time',
    intervalValue: 6,
    intervalMax: null,
    intervalUnit: 'months',
    lastServiceDate: null,
    lastServiceMileage: null,
    parts: '',
    notes: '',
    createdAt: now,
    updatedAt: now,
  }
}
