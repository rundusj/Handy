import type { Asset, MaintenanceItem, PhotoRecord, Place, ServiceLog } from '../types'
import { DATA_VERSION } from '../types'
import { ensureHierarchy, migratePlace, prefillCarYears } from './hierarchy'
import { migrateAsset, migrateCategories, migrateItem } from './migrate'
import { applyLastService } from './service'

const DB_NAME = 'handy'
const DB_VERSION = 2

export interface HandySnapshot {
  places: Place[]
  assets: Asset[]
  items: MaintenanceItem[]
  logs: ServiceLog[]
  photos: PhotoRecord[]
  categories: string[]
  seeded: boolean
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('places')) db.createObjectStore('places', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('items')) db.createObjectStore('items', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('logs')) db.createObjectStore('logs', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open IndexedDB'))
  })
}

function req<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'))
  })
}

export async function loadSnapshot(): Promise<HandySnapshot> {
  const db = await openDb()
  const tx = db.transaction(['places', 'assets', 'items', 'logs', 'photos', 'meta'], 'readonly')
  const [rawPlaces, rawAssets, rawItems, logs, photos, seededRow, categoriesRow, versionRow] = await Promise.all([
    req(tx.objectStore('places').getAll() as IDBRequest<unknown[]>),
    req(tx.objectStore('assets').getAll() as IDBRequest<unknown[]>),
    req(tx.objectStore('items').getAll() as IDBRequest<unknown[]>),
    req(tx.objectStore('logs').getAll() as IDBRequest<ServiceLog[]>),
    req(tx.objectStore('photos').getAll() as IDBRequest<PhotoRecord[]>),
    req(tx.objectStore('meta').get('seeded') as IDBRequest<{ key: string; value: boolean } | undefined>),
    req(tx.objectStore('meta').get('categories') as IDBRequest<{ key: string; value: string[] } | undefined>),
    req(tx.objectStore('meta').get('schemaVersion') as IDBRequest<{ key: string; value: number } | undefined>),
  ])
  await txDone(tx)
  db.close()

  const migratedAssets = rawAssets.map(migrateAsset)
  const hierarchy = ensureHierarchy(rawPlaces.map(migratePlace), migratedAssets)
  const years = prefillCarYears(hierarchy.assets)
  const assets = years.assets
  const items = rawItems.map((item, index) => applyLastService(migrateItem(item, index), logs))
  const categories = migrateCategories(categoriesRow?.value, assets)
  const snapshot = {
    places: [...hierarchy.places].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    assets: [...assets].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    items,
    logs,
    photos,
    categories,
    seeded: Boolean(seededRow?.value),
  }

  if (
    versionRow?.value !== DATA_VERSION ||
    hierarchy.changed ||
    years.changed ||
    rawItems.some((item) => !('timeIntervalValue' in (item as object)) || !('baselineServiceDate' in (item as object)) || !('partLines' in (item as object)))
  ) {
    await persistMigrated(snapshot)
  }
  return snapshot
}

async function persistMigrated(snapshot: HandySnapshot): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(['places', 'assets', 'items', 'meta'], 'readwrite')
  for (const place of snapshot.places) tx.objectStore('places').put(place)
  for (const asset of snapshot.assets) tx.objectStore('assets').put(asset)
  for (const item of snapshot.items) tx.objectStore('items').put(item)
  tx.objectStore('meta').put({ key: 'categories', value: snapshot.categories })
  tx.objectStore('meta').put({ key: 'schemaVersion', value: DATA_VERSION })
  await txDone(tx)
  db.close()
}

export async function putPlace(place: Place): Promise<void> {
  await putRecord('places', place)
}

export async function putAsset(asset: Asset): Promise<void> {
  await putRecord('assets', asset)
}

export async function putItem(item: MaintenanceItem): Promise<void> {
  await putRecord('items', item)
}

export async function putLog(log: ServiceLog): Promise<void> {
  await putRecord('logs', log)
}

export async function putPhoto(photo: PhotoRecord): Promise<void> {
  await putRecord('photos', photo)
}

export async function putCategories(categories: string[]): Promise<void> {
  const db = await openDb()
  const tx = db.transaction('meta', 'readwrite')
  tx.objectStore('meta').put({ key: 'categories', value: categories })
  await txDone(tx)
  db.close()
}

async function putRecord(store: string, value: unknown): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(store, 'readwrite')
  tx.objectStore(store).put(value)
  await txDone(tx)
  db.close()
}

export async function deletePlaceCascade(placeId: string): Promise<void> {
  const snapshot = await loadSnapshot()
  const systems = snapshot.assets.filter((asset) => asset.placeId === placeId)
  for (const system of systems) await deleteAssetCascade(system.id)
  const db = await openDb()
  const tx = db.transaction('places', 'readwrite')
  tx.objectStore('places').delete(placeId)
  await txDone(tx)
  db.close()
}

export async function deleteAssetCascade(assetId: string): Promise<void> {
  const snapshot = await loadSnapshot()
  const itemIds = new Set(snapshot.items.filter((item) => item.assetId === assetId).map((item) => item.id))
  const logs = snapshot.logs.filter((log) => log.assetId === assetId)
  const photoIds = new Set(logs.flatMap((log) => log.photoIds))
  const db = await openDb()
  const tx = db.transaction(['assets', 'items', 'logs', 'photos'], 'readwrite')
  tx.objectStore('assets').delete(assetId)
  for (const id of itemIds) tx.objectStore('items').delete(id)
  for (const log of logs) tx.objectStore('logs').delete(log.id)
  for (const id of photoIds) tx.objectStore('photos').delete(id)
  await txDone(tx)
  db.close()
}

export async function deleteItem(itemId: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction('items', 'readwrite')
  tx.objectStore('items').delete(itemId)
  await txDone(tx)
  db.close()
}

export async function deleteLog(logId: string): Promise<void> {
  const snapshot = await loadSnapshot()
  const log = snapshot.logs.find((entry) => entry.id === logId)
  const db = await openDb()
  const tx = db.transaction(['logs', 'photos'], 'readwrite')
  tx.objectStore('logs').delete(logId)
  const stillUsed = new Set(snapshot.logs.filter((entry) => entry.id !== logId).flatMap((entry) => entry.photoIds))
  for (const photoId of log?.photoIds ?? []) {
    if (!stillUsed.has(photoId)) tx.objectStore('photos').delete(photoId)
  }
  await txDone(tx)
  db.close()
}

export async function markSeeded(): Promise<void> {
  const db = await openDb()
  const tx = db.transaction('meta', 'readwrite')
  tx.objectStore('meta').put({ key: 'seeded', value: true })
  await txDone(tx)
  db.close()
}

export async function replaceAll(data: {
  places: Place[]
  assets: Asset[]
  items: MaintenanceItem[]
  logs: ServiceLog[]
  photos: PhotoRecord[]
  categories: string[]
}): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(['places', 'assets', 'items', 'logs', 'photos', 'meta'], 'readwrite')
  tx.objectStore('places').clear()
  tx.objectStore('assets').clear()
  tx.objectStore('items').clear()
  tx.objectStore('logs').clear()
  tx.objectStore('photos').clear()
  for (const place of data.places) tx.objectStore('places').put(place)
  for (const asset of data.assets) tx.objectStore('assets').put(asset)
  for (const item of data.items) tx.objectStore('items').put(applyLastService(item, data.logs))
  for (const log of data.logs) tx.objectStore('logs').put(log)
  for (const photo of data.photos) tx.objectStore('photos').put(photo)
  tx.objectStore('meta').put({ key: 'seeded', value: true })
  tx.objectStore('meta').put({ key: 'categories', value: data.categories })
  tx.objectStore('meta').put({ key: 'schemaVersion', value: DATA_VERSION })
  await txDone(tx)
  db.close()
}

export async function seedIfEmpty(
  places: Place[],
  assets: Asset[],
  items: MaintenanceItem[],
  categories: string[],
): Promise<boolean> {
  const snapshot = await loadSnapshot()
  if (snapshot.seeded || snapshot.assets.length > 0 || snapshot.places.length > 0) {
    if (!snapshot.seeded) await markSeeded()
    return false
  }
  const db = await openDb()
  const tx = db.transaction(['places', 'assets', 'items', 'meta'], 'readwrite')
  for (const place of places) tx.objectStore('places').put(place)
  for (const asset of assets) tx.objectStore('assets').put(asset)
  for (const item of items) tx.objectStore('items').put(item)
  tx.objectStore('meta').put({ key: 'seeded', value: true })
  tx.objectStore('meta').put({ key: 'categories', value: categories })
  tx.objectStore('meta').put({ key: 'schemaVersion', value: DATA_VERSION })
  await txDone(tx)
  db.close()
  return true
}

export async function recomputeItemLastService(itemId: string): Promise<void> {
  const snapshot = await loadSnapshot()
  const item = snapshot.items.find((entry) => entry.id === itemId)
  if (!item) return
  await putItem({
    ...applyLastService(item, snapshot.logs),
    updatedAt: new Date().toISOString(),
  })
}
