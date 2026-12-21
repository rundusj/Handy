import type { CustomField } from '../types'
import { newId } from '../lib/dates'

export function FieldList({
  fields,
  onChange,
}: {
  fields: CustomField[]
  onChange: (fields: CustomField[]) => void
}) {
  return (
    <div className="stack">
      <div className="row spread">
        <strong className="small">Custom fields</strong>
        <button
          type="button"
          className="btn"
          onClick={() => onChange([...fields, { id: newId(), name: '', value: '' }])}
        >
          Add field
        </button>
      </div>
      {fields.map((field, index) => (
        <div className="grid-2" key={field.id}>
          <input
            aria-label={`Field ${index + 1} name`}
            placeholder="Name, e.g. MERV"
            value={field.name}
            onChange={(event) => {
              const next = [...fields]
              next[index] = { ...field, name: event.target.value }
              onChange(next)
            }}
          />
          <div className="row">
            <input
              aria-label={`Field ${index + 1} value`}
              placeholder="Value"
              value={field.value}
              onChange={(event) => {
                const next = [...fields]
                next[index] = { ...field, value: event.target.value }
                onChange(next)
              }}
            />
            <button
              type="button"
              className="btn"
              onClick={() => onChange(fields.filter((entry) => entry.id !== field.id))}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

export function FieldSummary({ fields }: { fields: CustomField[] }) {
  const shown = fields.filter((field) => field.name || field.value)
  if (shown.length === 0) return null
  return (
    <ul className="field-summary">
      {shown.map((field) => (
        <li key={field.id}>
          <strong>{field.name || 'Field'}:</strong> {field.value || '—'}
        </li>
      ))}
    </ul>
  )
}
