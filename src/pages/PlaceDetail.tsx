import { useMemo, useState } from 'react'
import { Breadcrumb } from '../components/Breadcrumb'
import { OverflowMenu } from '../components/OverflowMenu'
import { todayISO } from '../lib/dates'
import { countDue, systemTitle } from '../lib/hierarchy'
import { duplicateSystem, emptyAsset } from '../lib/forms'
import { FieldList, FieldSummary } from '../components/FieldList'
import { useStore } from '../store'
import type { Asset } from '../types'
import { AssetForm, labelForType } from './AssetsPage'

export function PlaceDetail({ placeId }: { placeId: string }) {
  const { places, assets, items, categories, saveAsset, saveItems, savePlace, savePlaces, removeAsset, removePlace } = useStore()
  const place = places.find((entry) => entry.id === placeId)
  const [editing, setEditing] = useState<Asset | null>(null)
  const [editingPlace, setEditingPlace] = useState(false)
  const [placeName, setPlaceName] = useState('')
  const [placeFields, setPlaceFields] = useState(place?.fields ?? [])
  const [placeNotes, setPlaceNotes] = useState('')
  const today = todayISO()

  const systems = useMemo(
    () => assets.filter((asset) => asset.placeId === placeId).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    [assets, placeId],
  )

  if (!place) return <p>Asset not found.</p>

  async function movePlace(direction: -1 | 1) {
    const current = places.find((entry) => entry.id === placeId)
    if (!current) return
    const index = places.findIndex((entry) => entry.id === current.id)
    const swap = places[index + direction]
    if (!swap) return
    await savePlaces([
      { ...current, sortOrder: swap.sortOrder },
      { ...swap, sortOrder: current.sortOrder },
    ])
  }

  async function move(system: Asset, direction: -1 | 1) {
    const index = systems.findIndex((entry) => entry.id === system.id)
    const swap = systems[index + direction]
    if (!swap) return
    await saveAsset({ ...system, sortOrder: swap.sortOrder })
    await saveAsset({ ...swap, sortOrder: system.sortOrder })
  }

  return (
    <div>
      <Breadcrumb parts={[{ label: 'Assets', hash: '#/' }, { label: place.name }]} />
      <div className="page-head">
        <div>
          <h1>{place.name}</h1>
          <p className="lede">Systems in this asset.</p>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setEditing({ ...emptyAsset(place.id), sortOrder: systems.length })}
          >
            Add system
          </button>
          <OverflowMenu label={`More actions for ${place.name}`}>
            <button type="button" onClick={() => { setPlaceName(place.name); setPlaceFields(place.fields ?? []); setPlaceNotes(place.notes); setEditingPlace(true) }}>Edit asset</button>
            <button type="button" disabled={places[0]?.id === place.id} onClick={() => void movePlace(-1)}>Move up</button>
            <button type="button" disabled={places[places.length - 1]?.id === place.id} onClick={() => void movePlace(1)}>Move down</button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (confirm(`Delete ${place.name} and its systems, items, and logs?`)) {
                  void removePlace(place.id).then(() => { window.location.hash = '#/' })
                }
              }}
            >
              Delete asset
            </button>
          </OverflowMenu>
        </div>
      </div>

      {editingPlace ? (
        <form
          className="card"
          onSubmit={(event) => {
            event.preventDefault()
            if (!placeName.trim()) return
            void savePlace({ ...place, name: placeName.trim(), fields: placeFields, notes: placeNotes }).then(() => setEditingPlace(false))
          }}
        >
          <div className="field">
            <label htmlFor="edit-place-name">Asset name</label>
            <input id="edit-place-name" value={placeName} onChange={(event) => setPlaceName(event.target.value)} />
          </div>
          <FieldList fields={placeFields} onChange={setPlaceFields} />
          <div className="field">
            <label htmlFor="edit-place-notes">Notes</label>
            <textarea id="edit-place-notes" value={placeNotes} onChange={(event) => setPlaceNotes(event.target.value)} />
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary">Save asset</button>
            <button type="button" className="btn" onClick={() => setEditingPlace(false)}>Cancel</button>
          </div>
        </form>
      ) : null}

      {(place.fields ?? []).length > 0 || place.notes ? (
        <section className="card">
          <FieldSummary fields={place.fields ?? []} />
          {place.notes ? <p className="small">{place.notes}</p> : null}
        </section>
      ) : null}

      {editing ? (
        <AssetForm
          asset={editing}
          categories={categories}
          places={places}
          onCancel={() => setEditing(null)}
          onSave={async (asset) => {
            await saveAsset(asset)
            setEditing(null)
          }}
        />
      ) : null}

      {systems.length === 0 ? <p className="empty">No systems yet.</p> : null}
      {systems.map((system, index) => {
        const systemItems = items.filter((item) => item.assetId === system.id)
        const counts = countDue(systemItems, [system], today)
        return (
          <section className="card browse-card" key={system.id}>
            <button type="button" className="place-open" onClick={() => { window.location.hash = `#/systems/${system.id}` }}>
              <strong>{systemTitle(system)}</strong>
              <span className="muted small">
                {labelForType(system.type)} · {systemItems.length} item{systemItems.length === 1 ? '' : 's'}
                {` · ${counts.overdue} overdue · ${counts.dueSoon} due soon`}
              </span>
            </button>
            <OverflowMenu label={`More actions for ${system.name}`}>
              <button type="button" onClick={() => setEditing(system)}>Edit</button>
              <button
                type="button"
                onClick={() => {
                  const copy = duplicateSystem(system, items, place.id, systems.length)
                  void saveAsset(copy.system).then(() => saveItems(copy.items))
                }}
              >
                Duplicate system
              </button>
              <button type="button" disabled={index === 0} onClick={() => void move(system, -1)}>Move up</button>
              <button type="button" disabled={index === systems.length - 1} onClick={() => void move(system, 1)}>Move down</button>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (confirm(`Delete ${system.name} and its items and logs?`)) void removeAsset(system.id)
                }}
              >
                Delete
              </button>
            </OverflowMenu>
          </section>
        )
      })}
    </div>
  )
}
