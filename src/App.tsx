import { useEffect, useMemo, useState } from 'react'
import { Layout, type RouteName } from './components/Layout'
import { AddPage } from './pages/AddPage'
import { AssetDetail } from './pages/AssetDetail'
import { AssetsPage } from './pages/AssetsPage'
import { Dashboard } from './pages/Dashboard'
import { HistoryPage } from './pages/HistoryPage'
import { SettingsPage } from './pages/SettingsPage'
import { StoreProvider, useStore } from './store'

function parseHash(hash: string): { route: RouteName; assetId?: string } {
  const path = hash.replace(/^#/, '') || '/'
  if (path.startsWith('/assets/')) return { route: 'assets', assetId: path.slice('/assets/'.length) }
  if (path.startsWith('/assets')) return { route: 'assets' }
  if (path.startsWith('/history')) return { route: 'history' }
  if (path.startsWith('/add')) return { route: 'add' }
  if (path.startsWith('/settings')) return { route: 'settings' }
  return { route: 'dashboard' }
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
      {parsed.route === 'assets' && parsed.assetId ? <AssetDetail assetId={parsed.assetId} /> : null}
      {parsed.route === 'assets' && !parsed.assetId ? <AssetsPage /> : null}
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
