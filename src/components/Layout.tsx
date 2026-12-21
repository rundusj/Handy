import type { ReactNode } from 'react'

export type RouteName = 'dashboard' | 'assets' | 'history' | 'add' | 'settings'

const NAV: Array<{ id: RouteName; label: string; hash: string }> = [
  { id: 'dashboard', label: 'Dashboard', hash: '#/' },
  { id: 'assets', label: 'Assets', hash: '#/assets' },
  { id: 'add', label: 'Add', hash: '#/add' },
  { id: 'history', label: 'History', hash: '#/history' },
  { id: 'settings', label: 'Data', hash: '#/settings' },
]

export function Layout({
  route,
  children,
}: {
  route: RouteName
  children: ReactNode
}) {
  return (
    <div className="app-shell">
      <nav className="side-nav" aria-label="Main">
        <p className="brand">
          Handy
          <span>Lutz home & vehicles</span>
        </p>
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn${route === item.id ? ' active' : ''}`}
            onClick={() => {
              window.location.hash = item.hash
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <main className="main">{children}</main>
      <nav className="bottom-nav" aria-label="Main">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn${route === item.id ? ' active' : ''}`}
            onClick={() => {
              window.location.hash = item.hash
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
