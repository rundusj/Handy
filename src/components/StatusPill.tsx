import type { DueStatus } from '../types'

const LABELS: Record<DueStatus, string> = {
  not_logged: 'Not logged yet',
  overdue: 'Overdue',
  due_soon: 'Due soon',
  upcoming: 'Upcoming',
}

export function StatusPill({ status }: { status: DueStatus }) {
  return <span className={`pill pill-${status}`}>{LABELS[status]}</span>
}
