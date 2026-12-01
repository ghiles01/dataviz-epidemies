import { describe, expect, it } from 'vitest'
import { formatDateCourte, formatEntier, formatPourcent, lundiDeSemaine, lundiSemaineIso } from './format'

describe('format', () => {
  it('formate les nombres à la française', () => {
    expect(formatEntier(1793)).toBe('1\u00a0793')
    expect(formatPourcent(48.5)).toBe('48,5 %')
  })
  it('trouve le lundi d’une semaine ISO', () => {
    expect(lundiSemaineIso(2020, 1).toISOString().slice(0, 10)).toBe('2019-12-30')
    expect(lundiSemaineIso(2026, 1).toISOString().slice(0, 10)).toBe('2025-12-29')
    expect(formatDateCourte(lundiDeSemaine(198850))).toBe('12 déc. 1988')
  })
})
