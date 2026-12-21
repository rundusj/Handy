import { Breadcrumb } from '../components/Breadcrumb'
import { StatusPill } from '../components/StatusPill'
import { formatDisplayDate, todayISO } from '../lib/dates'
import { formatInterval, getDueInfo } from '../lib/due'
import { useStore } from '../store'

export function ItemDetail({ systemId, itemId }: { systemId: string; itemId: string }) {
  const { places, assets, items, logs } = useStore()
  const system = assets.find((entry) => entry.id === systemId)
  const place = places.find((entry) => entry.id === system?.placeId)
  const item = items.find((entry) => entry.id === itemId)
  if (!system || !item) return <p>Item not found.</p>
  const due = getDueInfo(item, system, todayISO())
  const itemLogs = logs
    .filter((log) => log.itemId === item.id)
    .sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div>
      <Breadcrumb
        parts={[
          { label: 'Assets', hash: '#/' },
          { label: place?.name ?? 'Asset', hash: place ? `#/places/${place.id}` : '#/' },
          { label: system.name, hash: `#/systems/${system.id}` },
          { label: item.name },
        ]}
      />
      <div className="page-head">
        <div>
          <h1>{item.name}</h1>
          <p className="lede">{formatInterval(item)}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            sessionStorage.setItem('handy-draft', JSON.stringify({ placeId: place?.id, assetId: system.id, itemId: item.id, itemIds: [item.id], workDone: item.name }))
            window.location.hash = '#/add'
          }}
        >
          Log this item
        </button>
      </div>
      <section className="card">
        <StatusPill status={due.status} />
        {due.status !== 'not_logged' ? <p className="muted small">{due.summary}</p> : null}
        {item.lastServiceDate ? <p>Last service: {formatDisplayDate(item.lastServiceDate)}</p> : <p>Not logged yet</p>}
        {(item.partLines ?? []).length === 0 && item.parts ? <p>Parts: {item.parts}</p> : null}
        {(item.partLines ?? []).filter((part) => part.name || part.partNumber).map((part) => (
          <p key={part.id} className="small">
            {part.name || 'Part'}
            {part.partNumber ? ` · ${part.partNumber}` : ' · part number blank'}
            {part.quantity != null ? ` · qty ${part.quantity}` : ''}
          </p>
        ))}
        {item.fields.filter((field) => field.value).map((field) => (
          <p key={field.id}>{field.name}: {field.value}</p>
        ))}
        {item.notes ? <p>{item.notes}</p> : null}
      </section>
      <section className="card">
        <h2>History</h2>
        {itemLogs.length === 0 ? <p className="empty">No logs for this item.</p> : null}
        {itemLogs.map((log) => (
          <p key={log.id}>{formatDisplayDate(log.date)} · {log.workDone}</p>
        ))}
      </section>
    </div>
  )
}
