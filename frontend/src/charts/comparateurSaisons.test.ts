import { describe, expect, it } from 'vitest'
import type { IndicateurSaison, PointIncidence } from '../api/types'
import { courbesParSaison, ficheSaison, medianeParRang, momentDuRang, ordinal } from './comparateurSaisons'

function p(saison: string, rang: number, taux100k: number | null): PointIncidence {
  return { semaine: 0, saison, rang, taux100k, taux100kBas: null, taux100kHaut: null }
}

function ind(saison: string, taux100kPic: number, complete = true): IndicateurSaison {
  return { maladie: 'grippe', zone: 'FR', saison, taux100kPic, semainePic: null, rangPic: 10, cumul100k: null, nbSemaines: 52, complete }
}

describe('courbesParSaison', () => {
  it('range les valeurs par rang et trie les saisons', () => {
    const c = courbesParSaison([p('2001-02', 3, 50), p('2000-01', 0, 10), p('2000-01', 2, null)])
    expect([...c.keys()]).toEqual(['2000-01', '2001-02'])
    expect(c.get('2000-01')?.slice(0, 3)).toEqual([10, null, null])
    expect(c.get('2001-02')?.[3]).toBe(50)
    expect(c.get('2001-02')).toHaveLength(53)
  })
})

describe('medianeParRang', () => {
  it('ne prend que les saisons de la période de référence', () => {
    const c = courbesParSaison([
      p('1999-00', 0, 1000),
      p('2000-01', 0, 10),
      p('2001-02', 0, 20),
      p('2002-03', 0, 30),
      p('2019-20', 0, 40),
      p('2020-21', 0, 1000),
    ])
    expect(medianeParRang(c)[0]).toBe(25)
  })
  it('laisse vide un rang connu de trop peu de saisons (semaine 53)', () => {
    const c = courbesParSaison(['2000-01', '2001-02', '2002-03', '2003-04'].map((s, i) => p(s, 0, i)))
    c.get('2000-01')![52] = 5
    expect(medianeParRang(c)[52]).toBeNull()
  })
})

describe('ficheSaison', () => {
  const indicateurs = [ind('2014-15', 827), ind('2017-18', 600), ind('2025-26', 339), ind('1988-89', 1793, false), ind('2026-27', 131, false)]
  it('classe une saison complète parmi les saisons complètes', () => {
    const f = ficheSaison(indicateurs, 'grippe', 'FR', '2025-26')
    expect(f.classement).toBe(3)
    expect(f.nbSaisonsCompletes).toBe(3)
    expect(f.pic).toBe(339)
  })
  it('situe une saison incomplète sans la compter', () => {
    const f = ficheSaison(indicateurs, 'grippe', 'FR', '2026-27')
    expect(f.complete).toBe(false)
    expect(f.classement).toBe(4)
    expect(f.nbSaisonsCompletes).toBe(3)
  })
  it('renvoie une fiche vide pour une saison inconnue', () => {
    expect(ficheSaison(indicateurs, 'grippe', '11', '2025-26').pic).toBeNull()
  })
})

describe('textes', () => {
  it('écrit les rangs en français', () => {
    expect(ordinal(1)).toBe('1er')
    expect(ordinal(37)).toBe('37e')
  })
  it('situe un rang dans le mois', () => {
    expect(momentDuRang(18)).toBe('début janvier')
    expect(momentDuRang(0)).toBe('fin août') // semaine 35 : du lundi 28 août au dimanche 3 septembre (2023)
    expect(momentDuRang(1)).toBe('début septembre')
    expect(momentDuRang(52)).toBe('fin août')
  })
})
