import { expect, it } from 'vitest'
import { versCsv } from './csv'

it('écrit un CSV pour Excel en français', () => {
  expect(versCsv(['Région', 'Taux'], [['Corse', 48.5], ['A;"B"', null]])).toBe('Région;Taux\r\nCorse;48,5\r\n"A;""B""";')
})
