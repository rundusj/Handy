import { useMemo, useState } from 'react'
import { PhotoThumb } from '../components/PhotoThumb'
import { todayISO, newId } from '../lib/dates'
import { recognizeImage } from '../lib/ocr'
import { fileToPhoto } from '../lib/photos'
import { parseQuickAdd } from '../lib/quickAdd'
import { useStore } from '../store'
import type { PhotoRecord, QuickAddDraft, ServiceLog } from '../types'

const EMPTY_DRAFT: QuickAddDraft = {
  placeId: null,
  assetId: null,
  itemId: null,
  itemIds: [],
  date: todayISO(),
  mileage: null,
  workDone: '',
  parts: '',
  measurements: '',
  notes: '',
  cost: null,
  ocrText: '',
}

function readSessionDraft(): { draft: QuickAddDraft | null; text: string } {
  const raw = sessionStorage.getItem('handy-draft')
  if (!raw) return { draft: null, text: '' }
  try {
    const parsed = JSON.parse(raw) as Partial<QuickAddDraft>
    return {
      draft: {
        ...EMPTY_DRAFT,
        date: todayISO(),
        ...parsed,
        itemIds: parsed.itemIds ?? (parsed.itemId ? [parsed.itemId] : []),
      },
      text: parsed.ocrText || parsed.workDone || '',
    }
  } catch {
    return { draft: null, text: '' }
  }
}

export function AddPage() {
  const { places, assets, items, saveLogs } = useStore()
  const initial = readSessionDraft()
  const [text, setText] = useState(initial.text)
  const [draft, setDraft] = useState<QuickAddDraft | null>(initial.draft ?? { ...EMPTY_DRAFT, date: todayISO() })
  const [photos, setPhotos] = useState<PhotoRecord[]>([])
  const [ocrBusy, setOcrBusy] = useState(false)
  const [ocrStatus, setOcrStatus] = useState('')
  const [saving, setSaving] = useState(false)

  const resolvedPlaceId = draft?.placeId ?? assets.find((asset) => asset.id === draft?.assetId)?.placeId ?? null
  const placeSystems = useMemo(
    () => (resolvedPlaceId ? assets.filter((asset) => asset.placeId === resolvedPlaceId) : []),
    [assets, resolvedPlaceId],
  )
  const assetItems = useMemo(
    () => items
      .filter((item) => item.assetId === draft?.assetId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    [items, draft?.assetId],
  )

  function reviewText(source = text) {
    const parsed = parseQuickAdd(source, assets, items)
    setDraft({
      ...EMPTY_DRAFT,
      ...parsed,
      assetId: parsed.assetId ?? draft?.assetId ?? null,
      placeId: assets.find((asset) => asset.id === (parsed.assetId ?? draft?.assetId))?.placeId ?? draft?.placeId ?? null,
      itemId: parsed.itemId ?? draft?.itemId ?? null,
      itemIds: parsed.itemIds.length ? parsed.itemIds : (draft?.itemIds ?? []),
    })
  }

  async function onFiles(fileList: FileList | null) {
    if (!fileList?.length) return
    const nextPhotos: PhotoRecord[] = []
    for (const file of Array.from(fileList)) {
      nextPhotos.push(await fileToPhoto(file))
    }
    setPhotos((current) => [...current, ...nextPhotos])
    const first = nextPhotos[0]
    if (!first) return
    setOcrBusy(true)
    setOcrStatus('Reading photo…')
    try {
      const extracted = await recognizeImage(first.blob, (progress, status) => {
        setOcrStatus(`${status} ${Math.round(progress * 100)}%`)
      })
      const combined = [text, extracted].filter(Boolean).join('\n')
      setText(combined)
      const parsed = parseQuickAdd(combined, assets, items)
      setDraft({
        ...EMPTY_DRAFT,
        ...parsed,
        ocrText: extracted,
        notes: parsed.notes || extracted,
        assetId: parsed.assetId ?? draft?.assetId ?? null,
        placeId: assets.find((asset) => asset.id === (parsed.assetId ?? draft?.assetId))?.placeId ?? draft?.placeId ?? null,
        itemIds: parsed.itemIds.length ? parsed.itemIds : (draft?.itemIds ?? []),
      })
      setOcrStatus('Review the extracted text before saving.')
    } catch (err) {
      setOcrStatus(err instanceof Error ? err.message : 'OCR failed. You can still type the log.')
      setDraft((current) => current ?? { ...EMPTY_DRAFT, assetId: null })
    } finally {
      setOcrBusy(false)
    }
  }

  async function save() {
    if (!draft?.assetId || !draft.workDone.trim()) return
    const placeId = draft.placeId ?? assets.find((asset) => asset.id === draft.assetId)?.placeId
    if (!placeId) return
    setSaving(true)
    const selectedIds = draft.itemIds.length ? draft.itemIds : draft.itemId ? [draft.itemId] : [null]
    const createdAt = new Date().toISOString()
    const photoIds = photos.map((photo) => photo.id)
    const logs: ServiceLog[] = selectedIds.map((itemId) => ({
      id: newId(),
      assetId: draft.assetId!,
      itemId,
      date: draft.date || todayISO(),
      mileage: draft.mileage,
      workDone: draft.workDone.trim(),
      parts: draft.parts,
      measurements: draft.measurements,
      notes: draft.notes,
      cost: draft.cost,
      photoIds,
      createdAt,
    }))
    await saveLogs(logs, photos)
    sessionStorage.removeItem('handy-draft')
    setSaving(false)
    window.location.hash = `#/systems/${draft.assetId}`
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Add a log</h1>
          <p className="lede">Type a note, or attach a photo of a label, receipt, or lab report.</p>
        </div>
      </div>

      <section className="card">
        <div className="field">
          <label htmlFor="add-text">What happened?</label>
          <textarea
            id="add-text"
            data-testid="add-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Tesla Model Y cabin air filter, 18,420 miles, $36"
          />
        </div>
        <div className="row wrap">
          <label className="btn">
            Camera
            <input
              hidden
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(event) => void onFiles(event.target.files)}
            />
          </label>
          <label className="btn">
            Photo file
            <input
              data-testid="photo-file"
              hidden
              type="file"
              accept="image/*"
              onChange={(event) => void onFiles(event.target.files)}
            />
          </label>
          <button type="button" className="btn btn-primary" onClick={() => reviewText()} disabled={!text.trim()}>
            Review draft
          </button>
        </div>
        {ocrBusy || ocrStatus ? <p className="muted small">{ocrStatus}</p> : null}
        <div className="photo-row">
          {photos.map((photo) => (
            <PhotoThumb key={photo.id} photo={photo} alt="Attached photo" />
          ))}
        </div>
      </section>

      {draft ? (
        <section className="card" data-testid="ocr-draft">
          <h2>Review draft</h2>
          <p className="muted small">Edit anything that looks wrong, then save.</p>
          {draft.ocrText ? (
            <div className="field">
              <label htmlFor="ocr-text">Extracted text</label>
              <textarea
                id="ocr-text"
                data-testid="ocr-text"
                value={draft.ocrText}
                onChange={(event) => setDraft({ ...draft, ocrText: event.target.value })}
              />
            </div>
          ) : null}
          {photos[0] ? <PhotoThumb photo={photos[0]} alt="Draft photo" className="photo-large" /> : null}
          <div className="grid-2">
            <div className="field">
              <label htmlFor="draft-place">Asset</label>
              <select
                id="draft-place"
                value={resolvedPlaceId ?? ''}
                onChange={(event) => setDraft({ ...draft, placeId: event.target.value || null, assetId: null, itemId: null, itemIds: [] })}
              >
                <option value="">Choose asset</option>
                {places.map((place) => (
                  <option key={place.id} value={place.id}>{place.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="draft-asset">System</label>
              <select
                id="draft-asset"
                value={draft.assetId ?? ''}
                onChange={(event) => {
                  const system = assets.find((asset) => asset.id === event.target.value)
                  setDraft({ ...draft, assetId: event.target.value || null, placeId: system?.placeId ?? draft.placeId, itemId: null, itemIds: [] })
                }}
              >
                <option value="">Choose system</option>
                {placeSystems.map((asset) => (
                  <option key={asset.id} value={asset.id}>{asset.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <span className="muted small">Items serviced</span>
              {assetItems.length === 0 ? <p className="muted small">Choose a system to pick items.</p> : null}
              {assetItems.map((item) => {
                const checked = draft.itemIds.includes(item.id)
                return (
                  <label className="row" key={item.id}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const itemIds = checked
                          ? draft.itemIds.filter((id) => id !== item.id)
                          : [...draft.itemIds, item.id]
                        const names = assetItems.filter((entry) => itemIds.includes(entry.id)).map((entry) => entry.name)
                        setDraft({
                          ...draft,
                          itemIds,
                          itemId: itemIds[0] ?? null,
                          workDone:
                            draft.workDone.trim() && !draft.workDone.startsWith('Serviced ')
                              ? draft.workDone
                              : names.length
                                ? `Serviced ${names.join(', ')}`
                                : '',
                        })
                      }}
                    />
                    {item.name}
                  </label>
                )
              })}
            </div>
          </div>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="draft-date">Date</label>
              <input
                id="draft-date"
                type="date"
                value={draft.date}
                onChange={(event) => setDraft({ ...draft, date: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="draft-mileage">Mileage</label>
              <input
                id="draft-mileage"
                inputMode="numeric"
                value={draft.mileage ?? ''}
                onChange={(event) =>
                  setDraft({ ...draft, mileage: event.target.value ? Number(event.target.value) : null })
                }
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="draft-work">What was done</label>
            <input
              id="draft-work"
              value={draft.workDone}
              onChange={(event) => setDraft({ ...draft, workDone: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="draft-parts">Parts</label>
            <input
              id="draft-parts"
              value={draft.parts}
              onChange={(event) => setDraft({ ...draft, parts: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="draft-meas">Measurements</label>
            <input
              id="draft-meas"
              value={draft.measurements}
              onChange={(event) => setDraft({ ...draft, measurements: event.target.value })}
            />
          </div>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="draft-cost">Cost</label>
              <input
                id="draft-cost"
                inputMode="decimal"
                value={draft.cost ?? ''}
                onChange={(event) =>
                  setDraft({ ...draft, cost: event.target.value ? Number(event.target.value) : null })
                }
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="draft-notes">Notes</label>
            <textarea
              id="draft-notes"
              value={draft.notes}
              onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            />
          </div>
          {!resolvedPlaceId || !draft.assetId ? <p className="banner">Choose an asset and a system before saving.</p> : null}
          <button
            type="button"
            className="btn btn-primary"
            data-testid="save-log"
            disabled={saving || !resolvedPlaceId || !draft.assetId || !draft.workDone.trim()}
            onClick={() => void save()}
          >
            Confirm and save
          </button>
        </section>
      ) : null}
    </div>
  )
}
