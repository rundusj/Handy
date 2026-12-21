import { useMemo, useState } from 'react'
import { FieldList, FieldSummary } from '../components/FieldList'
import { formatPartLines, PartList } from '../components/PartList'
import { PhotoThumb } from '../components/PhotoThumb'
import { StatusPill } from '../components/StatusPill'
import { formatDisplayDate, todayISO } from '../lib/dates'
import { formatInterval, getDueInfo } from '../lib/due'
import { duplicateItem, emptyItem } from '../lib/forms'
import { systemTitle } from '../lib/hierarchy'
import { useStore } from '../store'
import type { MaintenanceItem } from '../types'
import { Breadcrumb } from '../components/Breadcrumb'
import { OverflowMenu } from '../components/OverflowMenu'
import { AssetForm, labelForType } from './AssetsPage'

export function AssetDetail({ assetId }: { assetId: string }) {
  const { places, assets, items, logs, photos, categories, saveAsset, removeAsset, saveItem, saveItems, removeItem } = useStore()
  const asset = assets.find((entry) => entry.id === assetId)
  const place = places.find((entry) => entry.id === asset?.placeId)
  const [editingAsset, setEditingAsset] = useState(false)
  const [editingItem, setEditingItem] = useState<MaintenanceItem | null>(null)
  const [duplicateTarget, setDuplicateTarget] = useState<Record<string, string>>({})
  const today = todayISO()

  const assetItems = useMemo(
    () =>
      items
        .filter((item) => item.assetId === assetId)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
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
        <button type="button" className="btn" onClick={() => { window.location.hash = '#/' }}>
          Back to assets
        </button>
      </div>
    )
  }

  async function moveItem(item: MaintenanceItem, direction: -1 | 1) {
    const index = assetItems.findIndex((entry) => entry.id === item.id)
    const swap = assetItems[index + direction]
    if (!swap) return
    await saveItems([
      { ...item, sortOrder: swap.sortOrder },
      { ...swap, sortOrder: item.sortOrder },
    ])
  }

  return (
    <div>
      <Breadcrumb
        parts={[
          { label: 'Assets', hash: '#/' },
          { label: place?.name ?? 'Asset', hash: place ? `#/places/${place.id}` : '#/' },
          { label: systemTitle(asset) },
        ]}
      />
      <div className="page-head">
        <div>
          <h1>{systemTitle(asset)}</h1>
          <p className="lede">
            {labelForType(asset.type)} · {asset.location}
            {asset.currentMileage != null ? ` · ${asset.currentMileage.toLocaleString()} mi` : ''}
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              sessionStorage.setItem('handy-draft', JSON.stringify({ placeId: asset.placeId, assetId: asset.id, itemIds: [] }))
              window.location.hash = '#/add'
            }}
          >
            Log service
          </button>
          <OverflowMenu label={`More actions for ${asset.name}`}>
            <button type="button" onClick={() => setEditingAsset(true)}>Edit system</button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (confirm(`Delete ${asset.name} and its items and logs?`)) {
                  void removeAsset(asset.id).then(() => {
                    window.location.hash = place ? `#/places/${place.id}` : '#/'
                  })
                }
              }}
            >
              Delete system
            </button>
          </OverflowMenu>
        </div>
      </div>

      {editingAsset ? (
        <AssetForm
          asset={asset}
          categories={categories}
          places={places}
          onCancel={() => setEditingAsset(false)}
          onSave={async (next) => {
            await saveAsset(next)
            setEditingAsset(false)
          }}
        />
      ) : (
        <section className="card">
          <FieldSummary fields={asset.fields} />
          {asset.specs ? <p><strong>Other specs:</strong> {asset.specs}</p> : null}
          {asset.notes ? <p className="small">{asset.notes}</p> : null}
        </section>
      )}

      <div className="section-title">
        <h2>Maintenance items</h2>
        <button
          type="button"
          className="btn"
          onClick={() => setEditingItem(emptyItem(asset.id, assetItems.length))}
        >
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

      {assetItems.map((item, index) => {
        const due = getDueInfo(item, asset, today)
        const size = item.fields.find((field) => /size/i.test(field.name))?.value
        return (
          <section className="card browse-card" key={item.id}>
            <button type="button" className="place-open" onClick={() => { window.location.hash = `#/systems/${asset.id}/items/${item.id}` }}>
              <div className="row spread">
                <strong>{item.name}</strong>
                <StatusPill status={due.status} />
              </div>
              <span className="muted small">
                {formatInterval(item)}
                {size ? ` · ${size}` : ''}
                {formatPartLines(item.partLines, item.parts) ? ` · ${formatPartLines(item.partLines, item.parts)}` : ''}
                {item.lastServiceDate ? ` · last ${formatDisplayDate(item.lastServiceDate)}` : ''}
              </span>
            </button>
            <OverflowMenu label={`More actions for ${item.name}`}>
              <button type="button" onClick={() => setEditingItem(item)}>Edit</button>
              <button type="button" disabled={index === 0} onClick={() => void moveItem(item, -1)}>Move up</button>
              <button type="button" disabled={index === assetItems.length - 1} onClick={() => void moveItem(item, 1)}>Move down</button>
              <button
                type="button"
                onClick={() => {
                  sessionStorage.setItem(
                    'handy-draft',
                    JSON.stringify({
                      placeId: asset.placeId,
                      assetId: asset.id,
                      itemId: item.id,
                      itemIds: [item.id],
                      workDone: item.name,
                    }),
                  )
                  window.location.hash = '#/add'
                }}
              >
                Log this item
              </button>
              <label className="overflow-field">
                Duplicate to
                <select
                  aria-label={`Duplicate ${item.name} to system`}
                  value={duplicateTarget[item.id] ?? ''}
                  onChange={(event) => setDuplicateTarget({ ...duplicateTarget, [item.id]: event.target.value })}
                >
                  <option value="">Choose system</option>
                  {assets.map((entry) => (
                    <option key={entry.id} value={entry.id}>{entry.name}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={!duplicateTarget[item.id]}
                onClick={() => {
                  const targetId = duplicateTarget[item.id]
                  if (!targetId) return
                  const nextOrder = items.filter((entry) => entry.assetId === targetId).length
                  void saveItem(duplicateItem(item, targetId, nextOrder))
                }}
              >
                Duplicate
              </button>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (confirm(`Delete ${item.name}?`)) void removeItem(item.id)
                }}
              >
                Delete
              </button>
            </OverflowMenu>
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
  const timeOn = form.timeIntervalValue != null
  const milesOn = form.mileageInterval != null

  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.name.trim()) return
        if (!timeOn && !milesOn) return
        void onSave({ ...form, name: form.name.trim() })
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
      <label className="row">
        <input
          type="checkbox"
          checked={timeOn}
          onChange={(event) =>
            setForm({
              ...form,
              timeIntervalValue: event.target.checked ? (form.timeIntervalValue ?? 6) : null,
              timeIntervalUnit: event.target.checked ? (form.timeIntervalUnit ?? 'months') : null,
              timeIntervalMax: event.target.checked ? form.timeIntervalMax : null,
            })
          }
        />
        Time interval
      </label>
      {timeOn ? (
        <div className="grid-2">
          <div className="field">
            <label htmlFor="item-interval">Every</label>
            <input
              id="item-interval"
              type="number"
              min={1}
              value={form.timeIntervalValue ?? 1}
              onChange={(event) => setForm({ ...form, timeIntervalValue: Number(event.target.value) })}
            />
          </div>
          <div className="field">
            <label htmlFor="item-unit">Unit</label>
            <select
              id="item-unit"
              value={form.timeIntervalUnit ?? 'months'}
              onChange={(event) =>
                setForm({ ...form, timeIntervalUnit: event.target.value as MaintenanceItem['timeIntervalUnit'] })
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
              value={form.timeIntervalMax ?? ''}
              onChange={(event) =>
                setForm({
                  ...form,
                  timeIntervalMax: event.target.value ? Number(event.target.value) : null,
                })
              }
            />
          </div>
        </div>
      ) : null}
      <label className="row">
        <input
          type="checkbox"
          checked={milesOn}
          onChange={(event) =>
            setForm({
              ...form,
              mileageInterval: event.target.checked ? (form.mileageInterval ?? 5000) : null,
            })
          }
        />
        Mileage interval
      </label>
      {milesOn ? (
        <div className="field">
          <label htmlFor="item-miles">Every miles</label>
          <input
            id="item-miles"
            type="number"
            min={1}
            value={form.mileageInterval ?? 5000}
            onChange={(event) => setForm({ ...form, mileageInterval: Number(event.target.value) })}
          />
        </div>
      ) : null}
      <div className="grid-2">
        <div className="field">
          <label htmlFor="item-last-date">Baseline last service date</label>
          <input
            id="item-last-date"
            data-testid="baseline-date"
            type="date"
            value={form.baselineServiceDate ?? ''}
            onChange={(event) => setForm({ ...form, baselineServiceDate: event.target.value || null })}
          />
        </div>
        <div className="field">
          <label htmlFor="item-last-miles">Baseline last service mileage</label>
          <input
            id="item-last-miles"
            data-testid="baseline-mileage"
            inputMode="numeric"
            value={form.baselineServiceMileage ?? ''}
            onChange={(event) =>
              setForm({
                ...form,
                baselineServiceMileage: event.target.value ? Number(event.target.value) : null,
              })
            }
          />
        </div>
      </div>
      <p className="muted small">
        Use a baseline when you know the last service but do not have a log. The effective last service is the newest of this baseline and the item logs.
      </p>
      <FieldList fields={form.fields} onChange={(fields) => setForm({ ...form, fields })} />
      <PartList parts={form.partLines ?? []} onChange={(partLines) => setForm({ ...form, partLines })} />
      {form.parts && (form.partLines ?? []).length === 0 ? (
        <div className="field">
          <label htmlFor="item-parts">Parts note</label>
          <input
            id="item-parts"
            value={form.parts}
            onChange={(event) => setForm({ ...form, parts: event.target.value })}
          />
        </div>
      ) : null}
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
