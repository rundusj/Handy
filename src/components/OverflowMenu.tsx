import { useEffect, useRef, useState, type ReactNode } from 'react'

export function OverflowMenu({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onPointer)
    return () => window.removeEventListener('mousedown', onPointer)
  }, [open])

  return (
    <div className="overflow" ref={root}>
      <button
        type="button"
        className="icon-btn"
        aria-label={label}
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation()
          setOpen((value) => !value)
        }}
      >
        More
      </button>
      {open ? (
        <div
          className="overflow-menu"
          onClick={(event) => {
            const target = event.target as HTMLElement
            if (target.closest('button')) setOpen(false)
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}
