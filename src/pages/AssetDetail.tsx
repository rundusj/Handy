import { useMemo, useState } from 'react'
import { PhotoThumb } from '../components/PhotoThumb'
import { StatusPill } from '../components/StatusPill'
import { formatDisplayDate, todayISO } from '../lib/dates'
import { formatInterval, getDueInfo } from '../lib/due'
import { emptyItem } from '../lib/forms'
import { useStore } from '../store'
import type { MaintenanceItem } from '../types'
import { AssetForm } from './AssetsPage'

export function AssetDetail({ assetId }: { assetId: string }) {
  const { assets, items, logs, photos, saveAsset, removeAsset, saveItem, removeItem } = useStore()
  const asset = assets.find((entry) => entry.id === assetId)
  const [editingAsset, setEditingAsset] = useState(false)
  const [editingItem, setEditingItem] = useState<MaintenanceItem | null>(null)
  const today = todayISO()

  const assetItems = useMemo(
    () => items.filter((item) => item.assetId === assetId),
    [items, assetId],
  )
  const assetLogs = useMemo(
    () =>
      logs
        .filter((log) => log.assetId === assetId)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [logs, assetId],
  )

  if (!asset) {
    return (
      <div>
        <p>Asset not found.</p>
        <button type="button" className="btn" onClick={() => { window.location.hash = '#/assets' }}>
          Back to assets
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{asset.name}</h1>
          <p className="lede">
            {asset.type === 'vehicle' ? 'Vehicle' : 'House system'} · {asset.location}
            {asset.currentMileage != null ? ` · ${asset.currentMileage.toLocaleString()} mi` : ''}
          </p>
        </div>
        <div className="row wrap">
          <button type="button" className="btn" onClick={() => setEditingAsset(true)}>Edit</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              sessionStorage.setItem('handy-draft', JSON.stringify({ assetId: asset.id }))
              window.location.hash = '#/add'
            }}
          >
            Log service
          </button>
        </div>
      </div>

      {editingAsset ? (
        <AssetForm
          asset={asset}
          onCancel={() => setEditingAsset(false)}
          onSave={async (next) => {
            await saveAsset(next)
            setEditingAsset(false)
          }}
        />
      ) : (
        <section className="card">
          <p><strong>Specs:</strong> {asset.specs || '—'}</p>
          <p><strong>Notes:</strong> {asset.notes || '—'}</p>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              if (confirm(`Delete ${asset.name} and its items and logs?`)) {
                void removeAsset(asset.id).then(() => {
                  window.location.hash = '#/assets'
                })
              }
            }}
          >
            Delete asset
          </button>
        </section>
      )}

      <div className="section-title">
        <h2>Maintenance items</h2>
        <button type="button" className="btn" onClick={() => setEditingItem(emptyItem(asset.id))}>
          Add item
        </button>
      </div>

      {editingItem ? (
        <ItemForm
          item={editingItem}
          onCancel={() => setEditingItem(null)}
          onSave={async (item) => {
            await saveItem(item)
            setEditingItem(null)
          }}
        />
      ) : null}

      {assetItems.map((item) => {
        const due = getDueInfo(item, asset, today)
        return (
          <section className="card" key={item.id}>
            <div className="row spread">
              <strong>{item.name}</strong>
              <StatusPill status={due.status} />
            </div>
            <p className="muted small">
              {formatInterval(item)} · {due.summary}
              {item.lastServiceDate ? ` · last ${formatDisplayDate(item.lastServiceDate)}` : ''}
              {item.lastServiceMileage != null ? ` · ${item.lastServiceMileage.toLocaleString()} mi` : ''}
            </p>
            {item.parts ? <p className="small">Parts: {item.parts}</p> : null}
            {item.notes ? <p className="small">{item.notes}</p> : null}
            <div className="row wrap">
              <button type="button" className="btn" onClick={() => setEditingItem(item)}>Edit item</button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  sessionStorage.setItem(
                    'handy-draft',
                    JSON.stringify({ assetId: asset.id, itemId: item.id, workDone: item.name }),
                  )
                  window.location.hash = '#/add'
                }}
              >
                Log this item
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  if (confirm(`Delete ${item.name}?`)) void removeItem(item.id)
                }}
              >
                Delete
              </button>
            </div>
          </section>
        )
      })}

      <div className="section-title">
        <h2>History</h2>
      </div>
      <section className="card">
        {assetLogs.length === 0 ? (
          <p className="empty">No service logs yet.</p>
        ) : (
          assetLogs.map((log) => (
            <article className="log-item" key={log.id}>
              <div className="row spread">
                <strong>{log.workDone}</strong>
                <span className="muted small">{formatDisplayDate(log.date)}</span>
              </div>
              <div className="muted small">
                {log.mileage != null ? `${log.mileage.toLocaleString()} mi · ` : ''}
                {log.cost != null ? `$${log.cost.toFixed(2)} · ` : ''}
                {log.parts || 'No parts listed'}
              </div>
              {log.measurements ? <div className="small">{log.measurements}</div> : null}
              {log.notes ? <div className="small">{log.notes}</div> : null}
              <div className="photo-row">
                {log.photoIds.map((photoId) => {
                  const photo = photos.find((entry) => entry.id === photoId)
                  return photo ? <PhotoThumb key={photoId} photo={photo} alt="Service photo" /> : null
                })}
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  )
}

function ItemForm({
  item,
  onSave,
  onCancel,
}: {
  item: MaintenanceItem
  onSave: (item: MaintenanceItem) => Promise<void>
  onCancel: () => void
}) {
  const [form, setForm] = useState(item)

  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.name.trim()) return
        void onSave({
          ...form,
          name: form.name.trim(),
          intervalUnit: form.intervalKind === 'mileage' ? 'miles' : form.intervalUnit === 'miles' ? 'months' : form.intervalUnit,
        })
      }}
    >
      <div className="field">
        <label htmlFor="item-name">Item name</label>
        <input
          id="item-name"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          required
        />
      </div>
      <div className="grid-2">
        <div className="field">
          <label htmlFor="item-kind">Interval type</label>
          <select
            id="item-kind"
            value={form.intervalKind}
            onChange={(event) => {
              const intervalKind = event.target.value as MaintenanceItem['intervalKind']
              setForm({
                ...form,
                intervalKind,
                intervalUnit: intervalKind === 'mileage' ? 'miles' : 'months',
                intervalMax: intervalKind === 'mileage' ? null : form.intervalMax,
              })
            }}
          >
            <option value="time">Time</option>
            <option value="mileage">Mileage</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="item-interval">Interval</label>
          <input
            id="item-interval"
            type="number"
            min={1}
            value={form.intervalValue}
            onChange={(event) => setForm({ ...form, intervalValue: Number(event.target.value) })}
          />
        </div>
      </div>
      {form.intervalKind === 'time' ? (
        <div className="grid-2">
          <div className="field">
            <label htmlFor="item-unit">Unit</label>
            <select
              id="item-unit"
              value={form.intervalUnit}
              onChange={(event) =>
                setForm({ ...form, intervalUnit: event.target.value as MaintenanceItem['intervalUnit'] })
              }
            >
              <option value="days">Days</option>
              <option value="months">Months</option>
              <option value="years">Years</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="item-max">Range end (optional)</label>
            <input
              id="item-max"
              type="number"
              min={1}
              value={form.intervalMax ?? ''}
              onChange={(event) =>
                setForm({
                  ...form,
                  intervalMax: event.target.value ? Number(event.target.value) : null,
                })
              }
            />
          </div>
        </div>
      ) : null}
      <div className="grid-2">
        <div className="field">
          <label htmlFor="item-last-date">Last service date</label>
          <input
            id="item-last-date"
            type="date"
            value={form.lastServiceDate ?? ''}
            onChange={(event) => setForm({ ...form, lastServiceDate: event.target.value || null })}
          />
        </div>
        <div className="field">
          <label htmlFor="item-last-miles">Last service mileage</label>
          <input
            id="item-last-miles"
            inputMode="numeric"
            value={form.lastServiceMileage ?? ''}
            onChange={(event) =>
              setForm({
                ...form,
                lastServiceMileage: event.target.value ? Number(event.target.value) : null,
              })
            }
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="item-parts">Parts</label>
        <input
          id="item-parts"
          value={form.parts}
          onChange={(event) => setForm({ ...form, parts: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="item-notes">Notes</label>
        <textarea
          id="item-notes"
          value={form.notes}
          onChange={(event) => setForm({ ...form, notes: event.target.value })}
        />
      </div>
      <div className="row">
        <button type="submit" className="btn btn-primary">Save item</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
