import { useMemo, useState } from 'react'
import { FieldList } from '../components/FieldList'
import { emptyAsset } from '../lib/forms'
import { useStore } from '../store'
import type { Asset } from '../types'

export function AssetsPage() {
  const { assets, categories, saveAsset } = useStore()
  const [editing, setEditing] = useState<Asset | null>(null)
  const [filter, setFilter] = useState('all')

  const visible = useMemo(
    () => assets.filter((asset) => filter === 'all' || asset.type === filter),
    [assets, filter],
  )

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Assets</h1>
          <p className="lede">House systems, vehicles, and anything else you maintain.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing(emptyAsset())}>
          New asset
        </button>
      </div>

      <div className="field">
        <label htmlFor="asset-filter">Filter by type</label>
        <select id="asset-filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All types</option>
          {categories.map((category) => (
            <option key={category} value={category}>{labelForType(category)}</option>
          ))}
        </select>
      </div>

      {editing ? (
        <AssetForm
          asset={editing}
          categories={categories}
          onCancel={() => setEditing(null)}
          onSave={async (asset) => {
            await saveAsset(asset)
            setEditing(null)
            window.location.hash = `#/assets/${asset.id}`
          }}
        />
      ) : null}

      <div className="asset-grid">
        {visible.map((asset) => (
          <button
            key={asset.id}
            type="button"
            className="card asset-link"
            onClick={() => {
              window.location.hash = `#/assets/${asset.id}`
            }}
          >
            <strong>{asset.name}</strong>
            <div className="muted small">
              {labelForType(asset.type)} · {asset.location}
            </div>
            {asset.currentMileage != null ? (
              <div className="small">{asset.currentMileage.toLocaleString()} mi</div>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  )
}

export function labelForType(type: string): string {
  if (type === 'house') return 'House'
  if (type === 'vehicle') return 'Vehicle'
  return type
}

export function AssetForm({
  asset,
  categories,
  places = [],
  onSave,
  onCancel,
}: {
  asset: Asset
  categories: string[]
  places?: Array<{ id: string; name: string }>
  onSave: (asset: Asset) => Promise<void>
  onCancel: () => void
}) {
  const [form, setForm] = useState(asset)
  const [addingType, setAddingType] = useState(!categories.includes(asset.type))
  const [customType, setCustomType] = useState(
    categories.includes(asset.type) ? '' : asset.type,
  )

  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.name.trim()) return
        const type = (addingType ? customType : form.type).trim() || 'house'
        void onSave({ ...form, name: form.name.trim(), type })
      }}
    >
      <div className="grid-2">
        <div className="field">
          <label htmlFor="asset-name">System name</label>
          <input
            id="asset-name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="asset-type">Type</label>
          <select
            id="asset-type"
            value={addingType ? '__custom__' : form.type}
            onChange={(event) => {
              if (event.target.value === '__custom__') {
                setAddingType(true)
                setCustomType('')
              } else {
                setAddingType(false)
                setCustomType('')
                setForm({ ...form, type: event.target.value })
              }
            }}
          >
            {categories.map((category) => (
              <option key={category} value={category}>{labelForType(category)}</option>
            ))}
            <option value="__custom__">Add a type…</option>
          </select>
        </div>
      </div>
      {places.length > 0 ? (
        <div className="field">
          <label htmlFor="asset-place">Asset</label>
          <select
            id="asset-place"
            value={form.placeId}
            onChange={(event) => setForm({ ...form, placeId: event.target.value })}
          >
            {places.map((place) => (
              <option key={place.id} value={place.id}>{place.name}</option>
            ))}
          </select>
        </div>
      ) : null}
      {addingType ? (
        <div className="field">
          <label htmlFor="asset-custom-type">New type</label>
          <input
            id="asset-custom-type"
            placeholder="pool, generator, appliance…"
            value={customType}
            onChange={(event) => setCustomType(event.target.value)}
          />
        </div>
      ) : null}
      <div className="grid-2">
        <div className="field">
          <label htmlFor="asset-year">Year</label>
          <input
            id="asset-year"
            inputMode="numeric"
            value={form.year ?? ''}
            onChange={(event) => setForm({ ...form, year: event.target.value ? Number(event.target.value) : null })}
          />
        </div>
        <div className="field">
          <label htmlFor="asset-location">Location</label>
          <input
            id="asset-location"
            value={form.location}
            onChange={(event) => setForm({ ...form, location: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="asset-mileage">Current mileage</label>
          <input
            id="asset-mileage"
            inputMode="numeric"
            value={form.currentMileage ?? ''}
            onChange={(event) =>
              setForm({
                ...form,
                currentMileage: event.target.value ? Number(event.target.value) : null,
              })
            }
          />
        </div>
      </div>
      <FieldList fields={form.fields} onChange={(fields) => setForm({ ...form, fields })} />
      <div className="field">
        <label htmlFor="asset-specs">Other specs</label>
        <textarea
          id="asset-specs"
          value={form.specs}
          onChange={(event) => setForm({ ...form, specs: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="asset-notes">Notes</label>
        <textarea
          id="asset-notes"
          value={form.notes}
          onChange={(event) => setForm({ ...form, notes: event.target.value })}
        />
      </div>
      <div className="row">
        <button type="submit" className="btn btn-primary">Save asset</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
