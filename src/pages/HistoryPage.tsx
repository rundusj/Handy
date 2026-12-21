import { useMemo, useState } from 'react'
import { PhotoThumb } from '../components/PhotoThumb'
import { formatDisplayDate } from '../lib/dates'
import { useStore } from '../store'

export function HistoryPage() {
  const { places, assets, items, logs, photos, removeLog } = useStore()
  const [assetId, setAssetId] = useState('all')

  const rows = useMemo(() => {
    return logs
      .filter((log) => assetId === 'all' || log.assetId === assetId)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  }, [logs, assetId])

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>History</h1>
          <p className="lede">Service logs across the house and vehicles, newest first.</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="history-asset">System</label>
        <select id="history-asset" value={assetId} onChange={(event) => setAssetId(event.target.value)}>
          <option value="all">All systems</option>
          {assets.map((asset) => (
            <option key={asset.id} value={asset.id}>{asset.name}</option>
          ))}
        </select>
      </div>
      <section className="card">
        {rows.length === 0 ? (
          <p className="empty">No logs yet.</p>
        ) : (
          rows.map((log) => {
            const asset = assets.find((entry) => entry.id === log.assetId)
            const place = places.find((entry) => entry.id === asset?.placeId)
            const item = items.find((entry) => entry.id === log.itemId)
            return (
              <article className="log-item" key={log.id}>
                <div className="row spread">
                  <strong>{log.workDone}</strong>
                  <span className="muted small">{formatDisplayDate(log.date)}</span>
                </div>
                <div className="muted small">
                  {place?.name ?? 'Unknown asset'}
                  {asset ? ` · ${asset.name}` : ''}
                  {item ? ` · ${item.name}` : ''}
                  {log.mileage != null ? ` · ${log.mileage.toLocaleString()} mi` : ''}
                  {log.cost != null ? ` · $${log.cost.toFixed(2)}` : ''}
                </div>
                {log.parts ? <div className="small">Parts: {log.parts}</div> : null}
                {log.measurements ? <div className="small">{log.measurements}</div> : null}
                {log.notes ? <div className="small">{log.notes}</div> : null}
                <div className="photo-row">
                  {log.photoIds.map((photoId) => {
                    const photo = photos.find((entry) => entry.id === photoId)
                    return photo ? <PhotoThumb key={photoId} photo={photo} alt="Service photo" /> : null
                  })}
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    if (confirm('Delete this log?')) void removeLog(log.id)
                  }}
                >
                  Delete log
                </button>
              </article>
            )
          })
        )}
      </section>
    </div>
  )
}
