import { DATA_VERSION, type Asset, type HandyBackup, type MaintenanceItem, type PhotoRecord, type ServiceLog } from '../types'
import { blobToBase64, base64ToBlob } from './photos'
import { assertSupportedBackupVersion, migrateAsset, migrateCategories, migrateItem } from './migrate'
import { applyLastService } from './service'

export async function buildBackup(
  assets: Asset[],
  items: MaintenanceItem[],
  logs: ServiceLog[],
  photos: PhotoRecord[],
  categories: string[],
): Promise<HandyBackup> {
  const encoded = []
  for (const photo of photos) {
    encoded.push({
      id: photo.id,
      mimeType: photo.mimeType,
      createdAt: photo.createdAt,
      dataBase64: await blobToBase64(photo.blob),
    })
  }
  return {
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    categories,
    assets,
    items,
    logs,
    photos: encoded,
  }
}

export function backupToRecords(backup: HandyBackup): {
  assets: Asset[]
  items: MaintenanceItem[]
  logs: ServiceLog[]
  photos: PhotoRecord[]
  categories: string[]
} {
  assertSupportedBackupVersion(backup.version)
  if (!Array.isArray(backup.assets) || !Array.isArray(backup.logs)) {
    throw new Error('This file is not a Handy backup.')
  }
  const assets = backup.assets.map(migrateAsset)
  const logs = backup.logs
  const items = (backup.items ?? []).map((item, index) => applyLastService(migrateItem(item, index), logs))
  return {
    assets,
    items,
    logs,
    categories: migrateCategories(backup.categories, assets),
    photos: (backup.photos ?? []).map((photo) => ({
      id: photo.id,
      mimeType: photo.mimeType,
      createdAt: photo.createdAt,
      blob: base64ToBlob(photo.dataBase64, photo.mimeType),
    })),
  }
}

export function logsToCsv(
  logs: ServiceLog[],
  assets: Asset[],
  items: MaintenanceItem[],
): string {
  const assetName = new Map(assets.map((asset) => [asset.id, asset.name]))
  const itemName = new Map(items.map((item) => [item.id, item.name]))
  const header = [
    'date',
    'asset',
    'item',
    'mileage',
    'work_done',
    'parts',
    'measurements',
    'notes',
    'cost',
    'photo_count',
  ]
  const rows = [...logs]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .map((log) =>
      [
        log.date,
        assetName.get(log.assetId) ?? '',
        log.itemId ? (itemName.get(log.itemId) ?? '') : '',
        log.mileage ?? '',
        log.workDone,
        log.parts,
        log.measurements,
        log.notes,
        log.cost ?? '',
        log.photoIds.length,
      ].map(csvCell),
    )
  return [header.join(','), ...rows.map((row) => row.join(','))].join('\n')
}

function csvCell(value: string | number): string {
  const text = String(value)
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export function downloadFile(filename: string, contents: Blob | string, mime: string): void {
  const blob = typeof contents === 'string' ? new Blob([contents], { type: mime }) : contents
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
