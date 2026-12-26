/**
 * CV dates are typed as text, because people know them to different precision:
 * a year, a month, sometimes a day. This is the one place that reads them.
 */
export interface DateParts {
  year: number
  /** 0 to 11, or null when only the year is known. */
  monthIndex: number | null
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
/** Words that people type for a job they still have. */
const ONGOING = /^(present|now|current|ongoing|today)$/i

function parts(year: number, month: number | null): DateParts | null {
  if (year < 1) return null
  if (month === null) return { year, monthIndex: null }
  return month >= 1 && month <= 12 ? { year, monthIndex: month - 1 } : null
}

/** Reads 2024, 2024-06, 2024-06-15, 06/2024, Jun 2024 and June 2024. */
export function parseDateParts(value: string): DateParts | null {
  const raw = value.trim()

  const year = raw.match(/^(\d{4})$/)
  if (year) return parts(Number(year[1]), null)

  const yearMonth = raw.match(/^(\d{4})-(\d{1,2})$/)
  if (yearMonth) return parts(Number(yearMonth[1]), Number(yearMonth[2]))

  const monthYear = raw.match(/^(\d{1,2})\/(\d{4})$/)
  if (monthYear) return parts(Number(monthYear[2]), Number(monthYear[1]))

  const named = raw.match(/^([A-Za-z]{3,9})\.?,?\s+(\d{4})$/)
  if (named) {
    const typed = named[1].toLowerCase()
    // "Sept" is common and is not the first three letters plus nothing.
    const month = MONTHS.findIndex((name) => name.startsWith(typed) || (typed === 'sept' && name === 'september'))
    return month === -1 ? null : parts(Number(named[2]), month + 1)
  }

  const full = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (full) {
    const date = new Date(Date.UTC(Number(full[1]), Number(full[2]) - 1, Number(full[3])))
    const exists = date.toISOString().startsWith(raw)
    return exists ? parts(Number(full[1]), Number(full[2])) : null
  }

  return null
}

export function isOngoing(value: string): boolean {
  return value.trim() === '' || ONGOING.test(value.trim())
}

const UNREADABLE = 'is not a date the CV can format. Try Jun 2024 or 2024'

/** What to say about a single date, or null when there is nothing to say. */
export function describeDateProblem(value: string): string | null {
  return value.trim() === '' || parseDateParts(value) ? null : `"${value.trim()}" ${UNREADABLE}`
}

/** What to say about each end of a range. An empty end means the present. */
export function describeRangeProblem(start: string, end: string): { start: string | null; end: string | null } {
  const from = parseDateParts(start)
  const to = parseDateParts(end)
  const endProblem = isOngoing(end) ? null : describeDateProblem(end)
  if (from && to) {
    const sameYearUnknownMonth = from.year === to.year && (from.monthIndex === null || to.monthIndex === null)
    const months = (date: DateParts) => date.year * 12 + (date.monthIndex ?? 0)
    if (!sameYearUnknownMonth && months(to) < months(from)) {
      return { start: null, end: 'The end is before the start' }
    }
  }
  return { start: describeDateProblem(start), end: endProblem }
}
