import { describe, expect, it } from 'vitest'
import type { LigneSaison, VirusSaison } from '../api/types'
import { formatPart, preparerVirusVaccin, segmentsEmpiles } from './virusVaccin'

function ligne(saison: string, partH1n1: number | null, partH3n2: number | null, partB: number | null): LigneSaison {
  return {
    saison,
    taux100kPic: 500,
    semainePic: null,
    cumul100k: null,
    couv65plus: null,
    couvMoins65Risque: null,
    partH1n1,
    partH3n2,
    partB,
    dominant: null,
    soucheH3n2Changee: true,
    efficacite: 19,
    efficaciteBas: 10,
    efficaciteHaut: 27,
    apresRupture2020: false,
  }
}

describe('preparerVirusVaccin', () => {
  it('garde les saisons depuis 2008-09, triées, avec le nombre de virus', () => {
    const virus = [{ saison: '2014-15', total: 2400 } as VirusSaison]
    const s = preparerVirusVaccin([ligne('2014-15', 0.139, 0.332, 0.529), ligne('2007-08', 0, 0, 1), ligne('2009-10', 1, 0, 0)], virus)
    expect(s.map((x) => x.saison)).toEqual(['2009-10', '2014-15'])
    expect(s[1].nbVirus).toBe(2400)
    expect(s[0].nbVirus).toBeNull()
    expect(s[1].parts.partH3n2).toBe(0.332)
  })
})

describe('segmentsEmpiles', () => {
  it('empile H1N1, H3N2 puis B de 0 à 1', () => {
    const seg = segmentsEmpiles({ partH1n1: 0.2, partH3n2: 0.3, partB: 0.5 })
    expect(seg.map((x) => x.cle)).toEqual(['partH1n1', 'partH3n2', 'partB'])
    expect(seg[1].debut).toBeCloseTo(0.2)
    expect(seg[2].fin).toBeCloseTo(1)
  })
  it('compte une part manquante comme vide', () => {
    expect(segmentsEmpiles({ partH1n1: null, partH3n2: 0.4, partB: 0.6 })[0].part).toBe(0)
  })
})

describe('formatPart', () => {
  it('arrondit en pourcentage', () => {
    expect(formatPart(0.332)).toBe('33 %')
    expect(formatPart(null)).toBe('–')
  })
})
