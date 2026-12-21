import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Asset, MaintenanceItem, PhotoRecord, Place, ServiceLog } from './types'
import {
  deleteAssetCascade,
  deletePlaceCascade,
  deleteItem,
  deleteLog,
  loadSnapshot,
  putAsset,
  putPlace,
  putCategories,
  putItem,
  putLog,
  putPhoto,
  recomputeItemLastService,
  replaceAll,
  seedIfEmpty,
} from './lib/db'
import { starterData } from './lib/seed'
import { withBaseline } from './lib/service'

interface HandyStore {
  ready: boolean
  error: string | null
  places: Place[]
  assets: Asset[]
  items: MaintenanceItem[]
  logs: ServiceLog[]
  photos: PhotoRecord[]
  categories: string[]
  refresh: () => Promise<void>
  savePlace: (place: Place) => Promise<void>
  savePlaces: (places: Place[]) => Promise<void>
  removePlace: (id: string) => Promise<void>
  saveAsset: (asset: Asset) => Promise<void>
  removeAsset: (id: string) => Promise<void>
  saveItem: (item: MaintenanceItem) => Promise<void>
  saveItems: (items: MaintenanceItem[]) => Promise<void>
  removeItem: (id: string) => Promise<void>
  saveLog: (log: ServiceLog, photos: PhotoRecord[]) => Promise<void>
  saveLogs: (logs: ServiceLog[], photos: PhotoRecord[]) => Promise<void>
  removeLog: (id: string) => Promise<void>
  saveCategories: (categories: string[]) => Promise<void>
  importBackup: (data: {
    places: Place[]
    assets: Asset[]
    items: MaintenanceItem[]
    logs: ServiceLog[]
    photos: PhotoRecord[]
    categories: string[]
  }) => Promise<void>
}

const StoreContext = createContext<HandyStore | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [places, setPlaces] = useState<Place[]>([])
  const [assets, setAssets] = useState<Asset[]>([])
  const [items, setItems] = useState<MaintenanceItem[]>([])
  const [logs, setLogs] = useState<ServiceLog[]>([])
  const [photos, setPhotos] = useState<PhotoRecord[]>([])
  const [categories, setCategories] = useState<string[]>(['house', 'vehicle'])

  const refresh = useCallback(async () => {
    const snapshot = await loadSnapshot()
    setPlaces(snapshot.places.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)))
    setAssets(snapshot.assets.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)))
    setItems(snapshot.items)
    setLogs(snapshot.logs)
    setPhotos(snapshot.photos)
    setCategories(snapshot.categories)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const starter = starterData()
        await seedIfEmpty(starter.places, starter.assets, starter.items, starter.categories)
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

  const savePlace = useCallback(
    async (place: Place) => {
      await putPlace({ ...place, updatedAt: new Date().toISOString() })
      await refresh()
    },
    [refresh],
  )

  const savePlaces = useCallback(
    async (next: Place[]) => {
      for (const place of next) await putPlace({ ...place, updatedAt: new Date().toISOString() })
      await refresh()
    },
    [refresh],
  )

  const removePlace = useCallback(
    async (id: string) => {
      await deletePlaceCascade(id)
      await refresh()
    },
    [refresh],
  )

  const saveAsset = useCallback(
    async (asset: Asset) => {
      await putAsset({ ...asset, updatedAt: new Date().toISOString() })
      const snapshot = await loadSnapshot()
      if (asset.type && !snapshot.categories.includes(asset.type)) {
        await putCategories([...snapshot.categories, asset.type])
      }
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
      const snapshot = await loadSnapshot()
      await putItem({
        ...withBaseline(
          item,
          { date: item.baselineServiceDate, mileage: item.baselineServiceMileage },
          snapshot.logs,
        ),
        updatedAt: new Date().toISOString(),
      })
      await refresh()
    },
    [refresh],
  )

  const saveItems = useCallback(
    async (nextItems: MaintenanceItem[]) => {
      const snapshot = await loadSnapshot()
      for (const item of nextItems) {
        await putItem({
          ...withBaseline(
            item,
            { date: item.baselineServiceDate, mileage: item.baselineServiceMileage },
            snapshot.logs,
          ),
          updatedAt: new Date().toISOString(),
        })
      }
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

  const saveLogs = useCallback(
    async (nextLogs: ServiceLog[], newPhotos: PhotoRecord[]) => {
      for (const photo of newPhotos) await putPhoto(photo)
      for (const log of nextLogs) await putLog(log)
      const itemIds = new Set(nextLogs.map((log) => log.itemId).filter((id): id is string => Boolean(id)))
      for (const itemId of itemIds) await recomputeItemLastService(itemId)
      const mileageLog = [...nextLogs].reverse().find((log) => log.mileage != null)
      if (mileageLog?.mileage != null) {
        const snapshot = await loadSnapshot()
        const asset = snapshot.assets.find((entry) => entry.id === mileageLog.assetId)
        if (asset && (asset.currentMileage == null || mileageLog.mileage >= asset.currentMileage)) {
          await putAsset({
            ...asset,
            currentMileage: mileageLog.mileage,
            updatedAt: new Date().toISOString(),
          })
        }
      }
      await refresh()
    },
    [refresh],
  )

  const saveLog = useCallback(
    async (log: ServiceLog, newPhotos: PhotoRecord[]) => {
      await saveLogs([log], newPhotos)
    },
    [saveLogs],
  )

  const removeLog = useCallback(
    async (id: string) => {
      const snapshot = await loadSnapshot()
      const log = snapshot.logs.find((entry) => entry.id === id)
      await deleteLog(id)
      if (log?.itemId) await recomputeItemLastService(log.itemId)
      await refresh()
    },
    [refresh],
  )

  const saveCategories = useCallback(
    async (next: string[]) => {
      await putCategories(next)
      await refresh()
    },
    [refresh],
  )

  const importBackup = useCallback(
    async (data: {
      places: Place[]
      assets: Asset[]
      items: MaintenanceItem[]
      logs: ServiceLog[]
      photos: PhotoRecord[]
      categories: string[]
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
      places,
      assets,
      items,
      logs,
      photos,
      categories,
      refresh,
      savePlace,
      savePlaces,
      removePlace,
      saveAsset,
      removeAsset,
      saveItem,
      saveItems,
      removeItem,
      saveLog,
      saveLogs,
      removeLog,
      saveCategories,
      importBackup,
    }),
    [
      ready,
      error,
      places,
      assets,
      items,
      logs,
      photos,
      categories,
      refresh,
      savePlace,
      savePlaces,
      removePlace,
      saveAsset,
      removeAsset,
      saveItem,
      saveItems,
      removeItem,
      saveLog,
      saveLogs,
      removeLog,
      saveCategories,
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
