import { describe, expect, it } from 'vitest'
import { describeDateProblem, describeRangeProblem, parseDateParts } from './dates'

describe('CV dates', () => {
  it.each([
    ['2024', { year: 2024, monthIndex: null }],
    ['2024-06', { year: 2024, monthIndex: 5 }],
    ['06/2024', { year: 2024, monthIndex: 5 }],
    ['6/2024', { year: 2024, monthIndex: 5 }],
    ['Jun 2024', { year: 2024, monthIndex: 5 }],
    ['June 2024', { year: 2024, monthIndex: 5 }],
    ['Sept 2024', { year: 2024, monthIndex: 8 }],
    [' 2024-02-29 ', { year: 2024, monthIndex: 1 }],
  ])('reads %s', (value, expected) => {
    expect(parseDateParts(value)).toEqual(expected)
  })

  it.each(['last summer', '2025-13', '13/2024', '2023-02-29', 'Junk 2024', '24', ''])('does not guess at %j', (value) => {
    expect(parseDateParts(value)).toBeNull()
  })

  it('explains an unreadable date and says what works', () => {
    expect(describeDateProblem('last summer')).toBe('"last summer" is not a date the CV can format. Try Jun 2024 or 2024')
    expect(describeDateProblem('')).toBeNull()
  })

  it.each([
    ['2025-06', '2023-01', 'The end is before the start'],
    ['2025-06', '', null],
    ['2025-06', 'Present', null],
    ['2025', '2025-03', null],
    ['2025-06', '2025-06', null],
  ])('checks a range from %j to %j', (start, end, expected) => {
    expect(describeRangeProblem(start, end)).toEqual({ start: null, end: expected })
  })
})
