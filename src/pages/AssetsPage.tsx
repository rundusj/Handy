import { useState } from 'react'
import { emptyAsset } from '../lib/forms'
import { useStore } from '../store'
import type { Asset } from '../types'

export function AssetsPage() {
  const { assets, saveAsset } = useStore()
  const [editing, setEditing] = useState<Asset | null>(null)

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Assets</h1>
          <p className="lede">House systems and vehicles.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing(emptyAsset())}>
          New asset
        </button>
      </div>

      {editing ? (
        <AssetForm
          asset={editing}
          onCancel={() => setEditing(null)}
          onSave={async (asset) => {
            await saveAsset(asset)
            setEditing(null)
            window.location.hash = `#/assets/${asset.id}`
          }}
        />
      ) : null}

      <div className="asset-grid">
        {assets.map((asset) => (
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
              {asset.type === 'vehicle' ? 'Vehicle' : 'House'} · {asset.location}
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

export function AssetForm({
  asset,
  onSave,
  onCancel,
}: {
  asset: Asset
  onSave: (asset: Asset) => Promise<void>
  onCancel: () => void
}) {
  const [form, setForm] = useState(asset)

  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.name.trim()) return
        void onSave({ ...form, name: form.name.trim() })
      }}
    >
      <div className="grid-2">
        <div className="field">
          <label htmlFor="asset-name">Name</label>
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
            value={form.type}
            onChange={(event) => setForm({ ...form, type: event.target.value as Asset['type'] })}
          >
            <option value="house">House system</option>
            <option value="vehicle">Vehicle</option>
          </select>
        </div>
      </div>
      <div className="grid-2">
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
      <div className="field">
        <label htmlFor="asset-specs">Specs / measurements</label>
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
