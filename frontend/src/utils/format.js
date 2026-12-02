const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

/** 430 -> "₹430" */
export function money(value) {
  return inr.format(Number(value) || 0)
}

/** Local date (not UTC) as YYYY-MM-DD */
export function toISODate(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayISO() {
  return toISODate(new Date())
}

/** Parse an ISO date as local noon so timezones never shift the day. */
function parseISODate(iso) {
  return new Date(`${iso}T12:00:00`)
}

export function addDaysISO(iso, days) {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

/**
 * Next `count` days, starting today, as objects ready for a date picker.
 * @returns {{iso: string, weekday: string, day: string, month: string, isToday: boolean}[]}
 */
export function nextDays(count = 7, fromISO = todayISO()) {
  const today = todayISO()
  return Array.from({ length: count }, (_, index) => {
    const iso = addDaysISO(fromISO, index)
    const date = parseISODate(iso)
    return {
      iso,
      weekday: iso === today ? 'Today' : date.toLocaleDateString('en-IN', { weekday: 'short' }),
      day: String(date.getDate()).padStart(2, '0'),
      month: date.toLocaleDateString('en-IN', { month: 'short' }),
      isToday: iso === today,
    }
  })
}

/** "2026-12-04" -> "Fri, 4 Dec" */
export function formatISODate(iso) {
  if (!iso) return ''
  return parseISODate(iso).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

/** "2026-12-04" -> "Friday, 4 December 2026" */
export function formatISODateLong(iso) {
  if (!iso) return ''
  return parseISODate(iso).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** "19:10" -> "7:10 PM" */
export function formatTime(time24) {
  if (!time24) return ''
  const [hours, minutes] = time24.split(':').map(Number)
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const hour12 = hours % 12 || 12
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`
}

/** 128 -> "2h 8m" */
export function formatDuration(minutes) {
  if (!minutes) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`
}

/** Sort a list of seat ids like A1, A10, B2 into row / number order. */
export function sortSeatIds(ids = []) {
  return [...ids].sort((a, b) => {
    const [rowA, numA] = [a[0], Number(a.slice(1))]
    const [rowB, numB] = [b[0], Number(b.slice(1))]
    return rowA === rowB ? numA - numB : rowA.localeCompare(rowB)
  })
}

/** Rating out of 10 -> "8.7" */
export function formatRating(rating) {
  if (!rating) return '—'
  return rating.toFixed(1)
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return count === 1 ? singular : pluralForm
}
