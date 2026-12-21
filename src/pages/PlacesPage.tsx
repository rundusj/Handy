import { useMemo, useState } from 'react'
import { todayISO } from '../lib/dates'
import { countDue } from '../lib/hierarchy'
import { emptyPlace } from '../lib/forms'
import { FieldList } from '../components/FieldList'
import { useStore } from '../store'
import type { Place } from '../types'

export function PlacesPage() {
  const { places, assets, items, savePlace } = useStore()
  const [editing, setEditing] = useState<Place | null>(null)
  const today = todayISO()

  const cards = useMemo(() => {
    return places.map((place) => {
      const systems = assets.filter((asset) => asset.placeId === place.id)
      const systemIds = new Set(systems.map((system) => system.id))
      const placeItems = items.filter((item) => systemIds.has(item.assetId))
      return { place, systems: systems.length, ...countDue(placeItems, systems, today) }
    })
  }, [places, assets, items, today])

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Assets</h1>
          <p className="lede">Open an asset to see its systems.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing(emptyPlace(places.length))}>
          Add asset
        </button>
      </div>

      <p className="due-summary">
        <button type="button" className="crumb" onClick={() => { window.location.hash = '#/due' }}>
          Open due list
        </button>
      </p>

      {editing ? (
        <form
          className="card"
          onSubmit={(event) => {
            event.preventDefault()
            if (!editing.name.trim()) return
            void savePlace({ ...editing, name: editing.name.trim() }).then(() => setEditing(null))
          }}
        >
          <div className="field">
            <label htmlFor="place-name">Asset name</label>
            <input id="place-name" value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
          </div>
          <FieldList fields={editing.fields ?? []} onChange={(fields) => setEditing({ ...editing, fields })} />
          <div className="field">
            <label htmlFor="place-notes">Notes</label>
            <textarea id="place-notes" value={editing.notes} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} />
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary">Save asset</button>
            <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      ) : null}

      <div className="stack">
        {cards.map(({ place, systems, overdue, dueSoon }) => (
          <button
            type="button"
            className="card place-open place-card"
            key={place.id}
            onClick={() => { window.location.hash = `#/places/${place.id}` }}
          >
            <strong>{place.name}</strong>
            <span className="muted small">
              {systems} system{systems === 1 ? '' : 's'} · {overdue} overdue · {dueSoon} due soon
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
