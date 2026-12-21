import { useMemo, useState } from 'react'
import { StatusPill } from '../components/StatusPill'
import { todayISO } from '../lib/dates'
import { compareDue, getDueInfo } from '../lib/due'
import { parseQuickAdd } from '../lib/quickAdd'
import { useStore } from '../store'
import type { DueStatus } from '../types'

export function Dashboard() {
  const { assets, items } = useStore()
  const [quick, setQuick] = useState('')
  const today = todayISO()

  const grouped = useMemo(() => {
    const assetMap = new Map(assets.map((asset) => [asset.id, asset]))
    const rows = items.map((item) => ({
      item,
      asset: assetMap.get(item.assetId),
      due: getDueInfo(item, assetMap.get(item.assetId), today),
    }))
    const byStatus = (status: DueStatus) =>
      rows.filter((row) => row.due.status === status).sort((a, b) => compareDue(a.due, b.due))
    return {
      notLogged: byStatus('not_logged'),
      overdue: byStatus('overdue'),
      dueSoon: byStatus('due_soon'),
      upcoming: byStatus('upcoming'),
    }
  }, [assets, items, today])

  function submitQuick() {
    const draft = parseQuickAdd(quick, assets, items, today)
    sessionStorage.setItem('handy-draft', JSON.stringify(draft))
    window.location.hash = '#/add'
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Due</h1>
          <p className="lede">Not logged yet, overdue, due soon, and upcoming work.</p>
        </div>
      </div>

      <section className="card">
        <div className="field">
          <label htmlFor="quick-add">Quick add</label>
          <textarea
            id="quick-add"
            data-testid="quick-add"
            placeholder="Replaced HVAC air filter 20x25x1 MERV 11, $24"
            value={quick}
            onChange={(event) => setQuick(event.target.value)}
          />
        </div>
        <div className="row wrap">
          <button type="button" className="btn btn-primary" onClick={submitQuick} disabled={!quick.trim()}>
            Review draft
          </button>
          <button type="button" className="btn" onClick={() => { window.location.hash = '#/add' }}>
            Log with photo
          </button>
        </div>
      </section>

      <DueSection title="Not logged yet" rows={grouped.notLogged} empty="Every item has a service log." />
      <DueSection title="Overdue" rows={grouped.overdue} empty="Nothing overdue." />
      <DueSection title="Due soon" rows={grouped.dueSoon} empty="Nothing due in the next 14 days or 500 miles." />
      <DueSection title="Upcoming" rows={grouped.upcoming} empty="No upcoming items." />
    </div>
  )
}

function DueSection({
  title,
  rows,
  empty,
}: {
  title: string
  rows: Array<{
    item: { id: string; name: string; assetId: string }
    asset?: { name: string }
    due: { status: DueStatus; summary: string }
  }>
  empty: string
}) {
  return (
    <section>
      <div className="section-title">
        <h2>{title}</h2>
        <span className="muted small">{rows.length}</span>
      </div>
      <div className="card">
        {rows.length === 0 ? (
          <p className="empty">{empty}</p>
        ) : (
          rows.map((row) => (
            <button
              key={row.item.id}
              type="button"
              className="due-item"
              onClick={() => {
                window.location.hash = `#/systems/${row.item.assetId}/items/${row.item.id}`
              }}
            >
              <div className="row spread">
                <strong>{row.item.name}</strong>
                <StatusPill status={row.due.status} />
              </div>
              <div className="muted small">
                {row.asset?.name ?? 'Unknown asset'} · {row.due.summary}
              </div>
            </button>
          ))
        )}
      </div>
    </section>
  )
}
