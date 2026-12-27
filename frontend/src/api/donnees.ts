/**
 * Lectures publiques : une fonction par fichier de public/donnees/ (et par route de /api/donnees).
 * Chaque fonction passe par lirePublic : API si elle est configurée, copie JSON sinon, avec cache.
 */
import { API_CONFIGUREE } from '../config'
import { appelApi, ErreurApi, lireFichier, lirePublic, premierRepondant } from './client'
import type {
  Article,
  ContoursRegions,
  Incidence,
  IndicateurSaison,
  LigneSaison,
  Maladie,
  SoucheVaccinale,
  VaccinationRegion,
  VirusSaison,
  Zone,
} from './types'

export const MALADIES: { code: Maladie; nom: string }[] = [
  { code: 'grippe', nom: 'Grippe' },
  { code: 'gastro', nom: 'Gastro' },
  { code: 'varicelle', nom: 'Varicelle' },
]

export function lireZones(): Promise<Zone[]> {
  return lirePublic('/api/donnees/zones', 'zones.json')
}

/** Série hebdomadaire de toutes les zones pour une maladie (≈ 2,5 Mo, mise en cache). */
export function lireIncidence(maladie: Maladie): Promise<Incidence> {
  return lirePublic(`/api/donnees/incidence?maladie=${maladie}`, `incidence-${maladie}.json`)
}

export function lireIndicateursSaison(): Promise<IndicateurSaison[]> {
  return lirePublic('/api/donnees/indicateurs-saison', 'indicateurs-saison.json')
}

export function lireVaccinationRegions(): Promise<VaccinationRegion[]> {
  return lirePublic('/api/donnees/vaccination-regions', 'vaccination-regions.json')
}

export function lireVirusSaison(): Promise<VirusSaison[]> {
  return lirePublic('/api/donnees/virus-saison', 'virus-saison.json')
}

export function lireSouchesVaccinales(): Promise<SoucheVaccinale[]> {
  return lirePublic('/api/donnees/souches-vaccinales', 'souches-vaccinales.json')
}

export function lireCroisementsSaisons(): Promise<LigneSaison[]> {
  return lirePublic('/api/croisements/saisons', 'croisements-saisons.json')
}

/** Contours des 13 régions (fichier statique, pas de route dans l'API). */
export function lireContoursRegions(): Promise<ContoursRegions> {
  return lireFichier('regions.geojson')
}

/**
 * Articles publiés. La copie de secours s'affiche si l'API tarde, puis `surMiseAJour` reçoit la liste de l'API dès
 * qu'elle répond : un article caché ou supprimé depuis la dernière copie disparaît alors de la page.
 * Pas de mise en mémoire : après une publication, la page montre tout de suite la nouvelle liste.
 */
export async function lireArticlesPublies(surMiseAJour?: (articles: Article[]) => void): Promise<Article[]> {
  if (!API_CONFIGUREE) return []
  const api = appelApi<Article[]>('/api/articles')
  if (surMiseAJour) api.then(surMiseAJour, () => {})
  try {
    return await premierRepondant(api, () => lireFichier<Article[]>('articles.json'))
  } catch {
    return []
  }
}

/** Un article publié (erreur 404 s'il n'existe pas ou n'est pas publié ; erreur 0 sans API). */
export function lireArticlePublie(id: number, surMiseAJour?: (article: Article | null) => void): Promise<Article> {
  // La copie de secours est la liste complète : on y cherche l'article. Une réponse 404 de l'API fait foi.
  const api = appelApi<Article>(`/api/articles/${id}`).catch((e: unknown) => {
    if (e instanceof ErreurApi && e.statut === 404) return null
    throw e
  })
  if (surMiseAJour) api.then(surMiseAJour, () => {})
  const copie = async () => {
    const article = (await lireFichier<Article[]>('articles.json')).find((a) => a.id === id)
    if (!article) throw new Error('Article absent de la copie de secours')
    return article
  }
  return premierRepondant<Article | null>(api, copie).then((article) => {
    if (!article) throw new ErreurApi(404, 'Article introuvable')
    return article
  })
}
