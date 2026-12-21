import type { PartLine } from '../types'
import { emptyPart } from '../lib/forms'

export function PartList({
  parts,
  onChange,
}: {
  parts: PartLine[]
  onChange: (parts: PartLine[]) => void
}) {
  return (
    <div className="stack">
      <div className="row spread">
        <strong className="small">Parts</strong>
        <button type="button" className="btn" onClick={() => onChange([...parts, emptyPart()])}>
          Add part
        </button>
      </div>
      {parts.map((part, index) => (
        <div className="part-row" key={part.id}>
          <input
            aria-label={`Part ${index + 1} name`}
            placeholder="Part name"
            value={part.name}
            onChange={(event) => {
              const next = [...parts]
              next[index] = { ...part, name: event.target.value }
              onChange(next)
            }}
          />
          <input
            aria-label={`Part ${index + 1} number`}
            placeholder="Part number"
            value={part.partNumber}
            onChange={(event) => {
              const next = [...parts]
              next[index] = { ...part, partNumber: event.target.value }
              onChange(next)
            }}
          />
          <input
            aria-label={`Part ${index + 1} quantity`}
            inputMode="numeric"
            placeholder="Qty"
            value={part.quantity ?? ''}
            onChange={(event) => {
              const next = [...parts]
              next[index] = { ...part, quantity: event.target.value ? Number(event.target.value) : null }
              onChange(next)
            }}
          />
          <button type="button" className="btn" onClick={() => onChange(parts.filter((entry) => entry.id !== part.id))}>
            Remove
          </button>
        </div>
      ))}
    </div>
  )
}

export function formatPartLines(parts: PartLine[] | undefined, legacyParts: string): string {
  const lines = (parts ?? []).filter((part) => part.name || part.partNumber)
  if (lines.length === 0) return legacyParts
  return lines
    .map((part) => {
      const qty = part.quantity != null ? ` ×${part.quantity}` : ''
      const number = part.partNumber ? ` (${part.partNumber})` : ''
      return `${part.name || 'Part'}${number}${qty}`
    })
    .join(', ')
}
