import { describe, expect, it } from 'vitest'
import type { Analyse, Article } from '../api/types'
import { graphiquesArticle, indexGraphique, normaliser, segmenterTexte, tempsLecture, themeArticle } from './segments'

function analyse(id: number, typeGraphique: string, config: Record<string, unknown> = {}): Analyse {
  return { id, titre: `A${id}`, typeGraphique, config, auteurId: 1, creeLe: '' }
}
function article(principale: Analyse | null, analyses?: Analyse[]): Article {
  return {
    id: 1, titre: 'T', chapeau: '', texte: '', statut: 'publie', analyseId: principale?.id ?? null, analyse: principale,
    analyses, auteurId: 1, auteurNom: 'Ana', commentaireAdmin: null, creeLe: '', modifieLe: '', publieLe: null,
  }
}

describe('segmenterTexte', () => {
  it('découpe le texte autour des graphiques principal et numérotés', () => {
    expect(segmenterTexte('Intro\n\n[graphique]\n\nSuite\n[Graphique: 12]\nFin')).toEqual([
      { type: 'texte', markdown: 'Intro\n\n' },
      { type: 'graphique', id: null },
      { type: 'texte', markdown: '\n\nSuite\n' },
      { type: 'graphique', id: 12 },
      { type: 'texte', markdown: '\nFin' },
    ])
  })

  it('garde « [graphique: un nom] » comme graphique principal et ignore un marqueur dans une phrase', () => {
    expect(segmenterTexte('[graphique: Sous-types]')).toEqual([{ type: 'graphique', id: null }])
    expect(segmenterTexte('Le [graphique:3] dans une phrase')).toEqual([
      { type: 'texte', markdown: 'Le [graphique:3] dans une phrase' },
    ])
  })
})

describe('graphiques et thème', () => {
  const cal = analyse(4, 'calendrier', { maladie: 'gastro' })
  const nuage = analyse(7, 'nuage_croisement')

  it('replie sur le graphique principal quand l’API ne renvoie pas la liste', () => {
    expect(graphiquesArticle(article(cal)).map((a) => a.id)).toEqual([4])
    expect(graphiquesArticle(article(cal, [cal, nuage])).map((a) => a.id)).toEqual([4, 7])
    expect(indexGraphique([cal, nuage], article(cal), 7)).toBe(1)
    expect(indexGraphique([cal, nuage], article(cal), null)).toBe(0)
    expect(indexGraphique([cal], article(cal), 99)).toBe(-1)
  })

  it('déduit le thème du graphique principal', () => {
    expect(themeArticle(article(cal))).toBe('Gastro-entérite')
    expect(themeArticle(article(nuage))).toBe('Vaccination')
    expect(themeArticle(article(analyse(1, 'comparateur', { maladie: 'grippe' })))).toBe('Grippe')
    expect(themeArticle(article(null))).toBe('Données')
  })

  it('compte le temps de lecture et normalise la recherche', () => {
    expect(tempsLecture({ titre: 'a', chapeau: '', texte: 'mot '.repeat(599) })).toBe(3)
    expect(tempsLecture({ titre: 'a', chapeau: '', texte: '' })).toBe(1)
    expect(normaliser('Épidémie GRIPPE')).toBe('epidemie grippe')
  })
})
