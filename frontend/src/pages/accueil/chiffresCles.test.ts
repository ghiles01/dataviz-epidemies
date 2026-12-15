import { describe, expect, it } from 'vitest'
import type { IndicateurSaison } from '../../api/types'
import { calculerChiffresCles } from './chiffresCles'

function ind(saison: string, taux100kPic: number, complete = true, zone = 'FR'): IndicateurSaison {
  return { maladie: 'grippe', zone, saison, taux100kPic, semainePic: null, rangPic: null, cumul100k: null, nbSemaines: 52, complete }
}

describe('calculerChiffresCles', () => {
  it('trouve le record, la médiane et la saison en cours', () => {
    const c = calculerChiffresCles([
      ind('2025-26', 339),
      ind('1988-89', 1793),
      ind('1984-85', 1155, false),
      ind('2014-15', 827),
      ind('2026-27', 131, false),
      ind('2014-15', 5000, true, '11'),
    ])
    expect(c.nbHivers).toBe(3)
    expect(c.premiereSaison).toBe('1984-85')
    expect(c.record).toEqual({ saison: '1988-89', pic: 1793 })
    expect(c.picMedian).toBe(827)
    expect(c.enCours).toEqual({ saison: '2026-27', pic: 131 })
    expect(c.dernierComplet).toEqual({ saison: '2025-26', rang: 3, nb: 3 })
  })
  it('ne plante pas sans données', () => {
    const c = calculerChiffresCles([])
    expect(c.record).toBeNull()
    expect(c.enCours).toBeNull()
    expect(c.dernierComplet).toBeNull()
  })
})
