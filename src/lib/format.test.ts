import { describe, expect, it } from 'vitest'
import { formatCompact, formatDuration, formatMilliseconds } from './format'

describe('formatDuration', () => {
  it('describes sub-second and second values', () => {
    expect(formatDuration(0)).toBe('instantly')
    expect(formatDuration(0.4)).toBe('less than a second')
    expect(formatDuration(1)).toBe('1 second')
    expect(formatDuration(45)).toBe('45 seconds')
  })

  it('moves up through the units', () => {
    expect(formatDuration(90)).toBe('1.5 minutes')
    expect(formatDuration(7200)).toBe('2 hours')
    expect(formatDuration(86400 * 3)).toBe('3 days')
  })

  it('keeps huge values readable instead of printing raw digits', () => {
    expect(formatDuration(31557600 * 2000)).toMatch(/thousand years$/)
    expect(formatDuration(31557600 * 5e6)).toMatch(/million years$/)
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('effectively forever')
  })
})

describe('formatCompact', () => {
  it('shortens large guess counts', () => {
    expect(formatCompact(1000)).toBe('1K')
    expect(formatCompact(1.2e10)).toBe('12B')
  })
})

describe('formatMilliseconds', () => {
  it('picks a sensible unit', () => {
    expect(formatMilliseconds(0.25)).toBe('250 µs')
    expect(formatMilliseconds(12.34)).toBe('12.3 ms')
    expect(formatMilliseconds(2500)).toBe('2.50 s')
  })
})
