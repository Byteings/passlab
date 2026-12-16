/**
 * Human-readable formatting for the very large and very small numbers this app
 * produces: crack times run from milliseconds to geological eras, and guess
 * counts reach 10^40.
 */

interface Unit {
  seconds: number
  singular: string
  plural: string
}

const UNITS: Unit[] = [
  { seconds: 31557600 * 1e9, singular: 'billion years', plural: 'billion years' },
  { seconds: 31557600 * 1e6, singular: 'million years', plural: 'million years' },
  { seconds: 31557600 * 1e3, singular: 'thousand years', plural: 'thousand years' },
  { seconds: 31557600, singular: 'year', plural: 'years' },
  { seconds: 2629800, singular: 'month', plural: 'months' },
  { seconds: 86400, singular: 'day', plural: 'days' },
  { seconds: 3600, singular: 'hour', plural: 'hours' },
  { seconds: 60, singular: 'minute', plural: 'minutes' },
  { seconds: 1, singular: 'second', plural: 'seconds' },
]

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return 'effectively forever'
  if (seconds <= 0) return 'instantly'
  if (seconds < 1) return 'less than a second'

  for (const unit of UNITS) {
    if (seconds < unit.seconds) continue
    const value = seconds / unit.seconds
    const rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10
    const label = rounded === 1 ? unit.singular : unit.plural
    return `${rounded.toLocaleString('en-US')} ${label}`
  }

  return 'less than a second'
}

const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '∞'
  return compact.format(value)
}

export function formatMilliseconds(ms: number): string {
  if (ms < 1) return `${(ms * 1000).toFixed(0)} µs`
  if (ms < 1000) return `${ms.toFixed(1)} ms`
  return `${(ms / 1000).toFixed(2)} s`
}
