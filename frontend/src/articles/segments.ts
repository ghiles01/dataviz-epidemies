/**
 * Découpage d'un article et informations dérivées (thème, temps de lecture), pour les pages Articles.
 *
 * Dans le texte, chaque ligne « [graphique] » place le graphique principal et chaque ligne
 * « [graphique:12] » place l'analyse n° 12 (une autre analyse de l'auteur). « [graphique: un nom] »
 * reste accepté et désigne le graphique principal.
 */
import type { Analyse, Article } from '../api/types'

export type Segment = { type: 'texte'; markdown: string } | { type: 'graphique'; id: number | null }

const MARQUEUR = /^[ \t]*\[graphique(?::[ \t]*([^\]\n]*))?\][ \t]*$/gim

export function segmenterTexte(texte: string): Segment[] {
  const segments: Segment[] = []
  let debut = 0
  for (const m of texte.matchAll(MARQUEUR)) {
    const avant = texte.slice(debut, m.index)
    if (avant.trim()) segments.push({ type: 'texte', markdown: avant })
    const suite = (m[1] ?? '').trim()
    segments.push({ type: 'graphique', id: /^\d+$/.test(suite) ? Number(suite) : null })
    debut = (m.index ?? 0) + m[0].length
  }
  const fin = texte.slice(debut)
  if (fin.trim()) segments.push({ type: 'texte', markdown: fin })
  return segments
}

/** Graphiques de l'article : principal puis insérés (repli sur le seul graphique principal). */
export function graphiquesArticle(article: Article): Analyse[] {
  if (article.analyses?.length) return article.analyses
  return article.analyse ? [article.analyse] : []
}

/** Index du graphique désigné par un marqueur (null : principal), ou -1 s'il n'est pas disponible. */
export function indexGraphique(graphiques: Analyse[], article: Article, id: number | null): number {
  const cible = id ?? article.analyseId
  return cible === null ? -1 : graphiques.findIndex((a) => a.id === cible)
}

export type Theme = 'Grippe' | 'Gastro-entérite' | 'Varicelle' | 'Vaccination' | 'Virus et vaccin' | 'Données'

export const THEMES: Theme[] = ['Grippe', 'Gastro-entérite', 'Varicelle', 'Vaccination', 'Virus et vaccin']

/** Icône de la charte (public/icones) associée à chaque thème. */
export const ICONES_THEMES: Record<Theme, string> = {
  Grippe: 'saisons.svg',
  'Gastro-entérite': 'tendance.svg',
  Varicelle: 'sante.svg',
  Vaccination: 'vaccin.svg',
  'Virus et vaccin': 'reseau.svg',
  Données: 'regions.svg',
}

/** Thème d'un article, d'après son graphique principal. */
export function themeArticle(article: Article): Theme {
  const a = graphiquesArticle(article)[0]
  if (!a) return 'Données'
  if (a.typeGraphique === 'nuage_croisement') return 'Vaccination'
  if (a.typeGraphique === 'virus_vaccin') return 'Virus et vaccin'
  const maladie = a.config.maladie
  if (maladie === 'gastro') return 'Gastro-entérite'
  if (maladie === 'varicelle') return 'Varicelle'
  return 'Grippe'
}

/** Temps de lecture arrondi à la minute (200 mots par minute, au moins 1). */
export function tempsLecture(article: Pick<Article, 'titre' | 'chapeau' | 'texte'>): number {
  const mots = `${article.titre} ${article.chapeau} ${article.texte}`.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(mots / 200))
}

/** Texte sans accents ni majuscules, pour la recherche. */
export function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}
