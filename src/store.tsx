import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Asset, MaintenanceItem, PhotoRecord, ServiceLog } from './types'
import {
  deleteAssetCascade,
  deleteItem,
  deleteLog,
  loadSnapshot,
  putAsset,
  putItem,
  putLog,
  putPhoto,
  replaceAll,
  seedIfEmpty,
} from './lib/db'
import { starterData } from './lib/seed'

interface HandyStore {
  ready: boolean
  error: string | null
  assets: Asset[]
  items: MaintenanceItem[]
  logs: ServiceLog[]
  photos: PhotoRecord[]
  refresh: () => Promise<void>
  saveAsset: (asset: Asset) => Promise<void>
  removeAsset: (id: string) => Promise<void>
  saveItem: (item: MaintenanceItem) => Promise<void>
  removeItem: (id: string) => Promise<void>
  saveLog: (log: ServiceLog, photos: PhotoRecord[]) => Promise<void>
  removeLog: (id: string) => Promise<void>
  importBackup: (data: {
    assets: Asset[]
    items: MaintenanceItem[]
    logs: ServiceLog[]
    photos: PhotoRecord[]
  }) => Promise<void>
}

const StoreContext = createContext<HandyStore | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [assets, setAssets] = useState<Asset[]>([])
  const [items, setItems] = useState<MaintenanceItem[]>([])
  const [logs, setLogs] = useState<ServiceLog[]>([])
  const [photos, setPhotos] = useState<PhotoRecord[]>([])

  const refresh = useCallback(async () => {
    const snapshot = await loadSnapshot()
    setAssets(snapshot.assets.sort((a, b) => a.name.localeCompare(b.name)))
    setItems(snapshot.items)
    setLogs(snapshot.logs)
    setPhotos(snapshot.photos)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const starter = starterData()
        await seedIfEmpty(starter.assets, starter.items)
        if (!cancelled) {
          await refresh()
          setReady(true)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load Handy')
          setReady(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refresh])

  const saveAsset = useCallback(
    async (asset: Asset) => {
      await putAsset({ ...asset, updatedAt: new Date().toISOString() })
      await refresh()
    },
    [refresh],
  )

  const removeAsset = useCallback(
    async (id: string) => {
      await deleteAssetCascade(id)
      await refresh()
    },
    [refresh],
  )

  const saveItem = useCallback(
    async (item: MaintenanceItem) => {
      await putItem({ ...item, updatedAt: new Date().toISOString() })
      await refresh()
    },
    [refresh],
  )

  const removeItem = useCallback(
    async (id: string) => {
      await deleteItem(id)
      await refresh()
    },
    [refresh],
  )

  const saveLog = useCallback(
    async (log: ServiceLog, newPhotos: PhotoRecord[]) => {
      for (const photo of newPhotos) await putPhoto(photo)
      await putLog(log)
      if (log.itemId) {
        const snapshot = await loadSnapshot()
        const item = snapshot.items.find((entry) => entry.id === log.itemId)
        if (item) {
          await putItem({
            ...item,
            lastServiceDate: log.date,
            lastServiceMileage: log.mileage ?? item.lastServiceMileage,
            updatedAt: new Date().toISOString(),
          })
        }
      }
      if (log.mileage != null) {
        const snapshot = await loadSnapshot()
        const asset = snapshot.assets.find((entry) => entry.id === log.assetId)
        if (asset && (asset.currentMileage == null || log.mileage >= asset.currentMileage)) {
          await putAsset({
            ...asset,
            currentMileage: log.mileage,
            updatedAt: new Date().toISOString(),
          })
        }
      }
      await refresh()
    },
    [refresh],
  )

  const removeLog = useCallback(
    async (id: string) => {
      await deleteLog(id)
      await refresh()
    },
    [refresh],
  )

  const importBackup = useCallback(
    async (data: {
      assets: Asset[]
      items: MaintenanceItem[]
      logs: ServiceLog[]
      photos: PhotoRecord[]
    }) => {
      await replaceAll(data)
      await refresh()
    },
    [refresh],
  )

  const value = useMemo(
    () => ({
      ready,
      error,
      assets,
      items,
      logs,
      photos,
      refresh,
      saveAsset,
      removeAsset,
      saveItem,
      removeItem,
      saveLog,
      removeLog,
      importBackup,
    }),
    [
      ready,
      error,
      assets,
      items,
      logs,
      photos,
      refresh,
      saveAsset,
      removeAsset,
      saveItem,
      removeItem,
      saveLog,
      removeLog,
      importBackup,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): HandyStore {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used within StoreProvider')
  return store
}
