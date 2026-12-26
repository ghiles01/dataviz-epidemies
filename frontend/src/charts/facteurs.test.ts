import { describe, expect, it } from 'vitest'
import type { HiverFacteurs } from './facteurs'
import { correlationFacteur, dessinerFacteurs, medianesVirus, seuilHasard } from './facteurs'

const hiver = (saison: string, pic: number, efficacite: number | null, virus: HiverFacteurs['virus']): HiverFacteurs => ({
  saison, pic, cumul: pic * 8, virus, efficacite, couverture: 50, rangPic: 20, apresRupture: saison >= '2019-20',
})
const hivers = [
  hiver('2014-15', 800, 20, 'H3N2'),
  hiver('2015-16', 600, 40, 'B'),
  hiver('2016-17', 400, 60, 'H3N2'),
  hiver('2020-21', 50, 10, null),
]

describe('facteurs', () => {
  it('calcule la corrélation sans 2020-21', () => {
    const { r, n } = correlationFacteur(hivers, 'efficacite', 'pic')
    expect(n).toBe(3)
    expect(r).toBeCloseTo(-1)
  })
  it('donne un seuil proche des tables de Student', () => {
    expect(seuilHasard(17)).toBeCloseTo(0.482, 2)
    expect(seuilHasard(12)).toBeCloseTo(0.576, 2)
  })
  it('médiane par virus', () => {
    expect(medianesVirus(hivers, 'pic').find((v) => v.virus === 'H3N2')).toEqual({ virus: 'H3N2', n: 2, mediane: 600 })
  })
  it('dessine quatre panneaux et se nettoie', () => {
    const div = document.createElement('div')
    const nettoyer = dessinerFacteurs(div, hivers, { mesure: 'cumul' })
    expect(div.querySelectorAll('g.panneau')).toHaveLength(4)
    nettoyer()
    expect(div.children).toHaveLength(0)
  })
})
