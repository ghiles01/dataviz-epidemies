import { describe, expect, it } from 'vitest'
import type { VaccinationRegion } from '../api/types'
import { libellesLegendeCarte } from './carteRegions'
import { couplesSaison, formatCouverture, pearson, texteCoefficient } from './nuageCroisement'

describe('pearson', () => {
  it('vaut 1 ou -1 pour une relation linéaire parfaite', () => {
    expect(pearson([[1, 2], [2, 4], [3, 6]])).toBeCloseTo(1)
    expect(pearson([[1, 6], [2, 4], [3, 2]])).toBeCloseTo(-1)
  })
  it('donne la valeur attendue sur un exemple', () => {
    // Exemple calculé à la main : r = 0,8
    expect(pearson([[1, 1], [2, 3], [3, 2], [4, 4]])).toBeCloseTo(0.8)
  })
  it('renvoie null avec moins de 3 points ou une variable constante', () => {
    expect(pearson([[1, 2], [2, 3]])).toBeNull()
    expect(pearson([[1, 2], [1, 3], [1, 4]])).toBeNull()
  })
})

describe('couplesSaison', () => {
  const l = (zone: string, saison: string, couv: number | null, pic: number | null): VaccinationRegion => ({
    zone,
    saison,
    couv65plus: couv,
    couvMoins65Risque: null,
    grippeTaux100kPic: pic,
  })
  it('garde la saison choisie et écarte les valeurs manquantes', () => {
    const lignes = [l('11', '2024-25', 50, 300), l('24', '2024-25', null, 200), l('27', '2023-24', 55, 100), l('28', '2024-25', 52, null)]
    expect(couplesSaison(lignes, 'couv65plus', '2024-25').map((c) => c.zone)).toEqual(['11'])
  })
})

describe('textes', () => {
  it('formate à la française', () => {
    expect(texteCoefficient(-0.351)).toBe('r = −0,35')
    expect(texteCoefficient(null)).toBe('r non calculable')
    expect(formatCouverture(48.5)).toBe('48,5 %')
    expect(libellesLegendeCarte([50, 52, 54, 56, 58, 60])).toEqual(['< 50 %', '50', '52', '54', '56', '58', '≥ 60 %'])
  })
})
