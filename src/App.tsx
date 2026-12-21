import { useEffect, useMemo, useState } from 'react'
import { Layout, type RouteName } from './components/Layout'
import { AddPage } from './pages/AddPage'
import { AssetDetail } from './pages/AssetDetail'
import { Dashboard } from './pages/Dashboard'
import { HistoryPage } from './pages/HistoryPage'
import { ItemDetail } from './pages/ItemDetail'
import { PlaceDetail } from './pages/PlaceDetail'
import { PlacesPage } from './pages/PlacesPage'
import { SettingsPage } from './pages/SettingsPage'
import { StoreProvider, useStore } from './store'

function parseHash(hash: string): {
  route: RouteName
  placeId?: string
  systemId?: string
  itemId?: string
} {
  const path = hash.replace(/^#/, '') || '/'
  const itemMatch = path.match(/^\/systems\/([^/]+)\/items\/([^/]+)/)
  if (itemMatch) return { route: 'assets', systemId: itemMatch[1], itemId: itemMatch[2] }
  if (path.startsWith('/systems/')) return { route: 'assets', systemId: path.slice('/systems/'.length) }
  if (path.startsWith('/places/')) return { route: 'assets', placeId: path.slice('/places/'.length) }
  if (path.startsWith('/due')) return { route: 'dashboard' }
  if (path.startsWith('/history')) return { route: 'history' }
  if (path.startsWith('/add')) return { route: 'add' }
  if (path.startsWith('/settings')) return { route: 'settings' }
  return { route: 'assets' }
}

function Shell() {
  const { ready, error } = useStore()
  const [hash, setHash] = useState(window.location.hash || '#/')

  useEffect(() => {
    const onHash = () => setHash(window.location.hash || '#/')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const parsed = useMemo(() => parseHash(hash), [hash])

  if (!ready) return <p className="main">Loading Handy…</p>
  if (error) return <p className="main">{error}</p>

  return (
    <Layout route={parsed.route}>
      {parsed.route === 'dashboard' ? <Dashboard /> : null}
      {parsed.route === 'assets' && parsed.itemId && parsed.systemId ? (
        <ItemDetail systemId={parsed.systemId} itemId={parsed.itemId} />
      ) : null}
      {parsed.route === 'assets' && parsed.systemId && !parsed.itemId ? <AssetDetail assetId={parsed.systemId} /> : null}
      {parsed.route === 'assets' && parsed.placeId ? <PlaceDetail placeId={parsed.placeId} /> : null}
      {parsed.route === 'assets' && !parsed.placeId && !parsed.systemId ? <PlacesPage /> : null}
      {parsed.route === 'history' ? <HistoryPage /> : null}
      {parsed.route === 'add' ? <AddPage /> : null}
      {parsed.route === 'settings' ? <SettingsPage /> : null}
    </Layout>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
