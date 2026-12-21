export function todayISO(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, (month ?? 1) - 1, day ?? 1)
}

export function formatDisplayDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return parseISODate(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function addInterval(
  iso: string,
  value: number,
  unit: 'days' | 'months' | 'years',
): string {
  const date = parseISODate(iso)
  if (unit === 'days') date.setDate(date.getDate() + value)
  if (unit === 'months') date.setMonth(date.getMonth() + value)
  if (unit === 'years') date.setFullYear(date.getFullYear() + value)
  return todayISO(date)
}

export function daysBetween(fromISO: string, toISO: string): number {
  const from = parseISODate(fromISO).getTime()
  const to = parseISODate(toISO).getTime()
  return Math.round((to - from) / 86_400_000)
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}
