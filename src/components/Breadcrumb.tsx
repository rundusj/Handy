export function Breadcrumb({
  parts,
}: {
  parts: Array<{ label: string; hash?: string }>
}) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      {parts.map((part, index) => (
        <span key={`${part.label}-${index}`}>
          {index > 0 ? <span className="muted"> / </span> : null}
          {part.hash ? (
            <button type="button" className="crumb" onClick={() => { window.location.hash = part.hash! }}>
              {part.label}
            </button>
          ) : (
            <span>{part.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

export function BackButton({ hash, label }: { hash: string; label: string }) {
  return (
    <button type="button" className="btn" onClick={() => { window.location.hash = hash }}>
      Back to {label}
    </button>
  )
}
