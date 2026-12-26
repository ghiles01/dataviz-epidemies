import { describe, expect, it } from 'vitest'
import type { IndicateurSaison, VaccinationRegion } from '../../api/types'
import { correlationsVaccination, resumeCalendrier, resumeComparateur, resumeVaccination } from './resumes'

function ind(saison: string, pic: number, complete = true): IndicateurSaison {
  return { maladie: 'grippe', zone: 'FR', saison, taux100kPic: pic, semainePic: null, rangPic: null, cumul100k: null, nbSemaines: 52, complete }
}

describe('resumeCalendrier', () => {
  it('donne les 5 plus forts et le plus récent', () => {
    const lignes = [
      ind('1988-89', 1793),
      ind('1993-94', 1565),
      ind('1989-90', 1463),
      ind('1995-96', 1299),
      ind('1996-97', 1106),
      ...['2001-02', '2002-03', '2003-04', '2005-06', '2006-07'].map((s) => ind(s, 400)),
      ind('2026-27', 5000, false),
    ]
    const texte = resumeCalendrier(lignes, 'grippe', 'FR')
    expect(texte).toContain('1988-89, 1993-94, 1989-90, 1995-96, 1996-97')
    expect(texte).toContain('Le plus récent d\'entre eux est 1996-97')
    expect(texte).toContain('sur 10')
  })
  it('se tait avec trop peu de saisons', () => {
    expect(resumeCalendrier([ind('2000-01', 300)], 'grippe', 'FR')).toBeNull()
  })
})

describe('resumeComparateur', () => {
  const base = { pic: 339, rangPic: 20, cumul: null, classementCumul: null }
  it('place les deux hivers par tiers', () => {
    expect(
      resumeComparateur([
        { ...base, saison: '2014-15', complete: true, classement: 13, nbSaisonsCompletes: 41 },
        { ...base, saison: '2025-26', complete: true, classement: 36, nbSaisonsCompletes: 41 },
      ]),
    ).toBe('Du plus fort au plus faible : 2014-15 est 13e sur 41, parmi les plus forts ; 2025-26 est 36e sur 41, parmi les plus calmes.')
  })
  it('signale une saison en cours', () => {
    expect(resumeComparateur([{ ...base, saison: '2026-27', complete: false, classement: 40, nbSaisonsCompletes: 41 }])).toContain(
      "n'est pas terminé",
    )
  })
})

describe('correlationsVaccination', () => {
  // Deux saisons : à l'intérieur de chacune, aucun lien ; entre les deux, la saison la plus vaccinée a moins de grippe.
  const v = (zone: string, saison: string, couv: number, pic: number): VaccinationRegion => ({
    zone,
    saison,
    couv65plus: couv,
    couvMoins65Risque: null,
    grippeTaux100kPic: pic,
  })
  const lignes = [
    v('a', 's1', 50, 500), v('b', 's1', 52, 520), v('c', 's1', 54, 500), v('d', 's1', 56, 520),
    v('a', 's2', 60, 100), v('b', 's2', 62, 120), v('c', 's2', 64, 100), v('d', 's2', 66, 120),
  ]
  it('sépare le lien entre saisons du lien à l\'intérieur des saisons', () => {
    const { global, intra } = correlationsVaccination(lignes, 'couv65plus')
    expect(global).toBeLessThan(-0.8)
    expect(Math.abs(intra as number)).toBeLessThan(0.5)
    expect(resumeVaccination(lignes, 'couv65plus')).toContain("d'un hiver à l'autre")
  })
})
