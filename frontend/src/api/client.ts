/**
 * Accès aux données.
 *
 * - lirePublic(cheminApi, fichierSecours) : interroge l'API si elle est configurée ; sinon, ou si elle ne
 *   répond pas, lit la copie JSON de secours dans public/donnees/ (cas de GitHub Pages). Les réponses sont
 *   gardées en mémoire : les gros fichiers d'incidence (≈ 2,5 Mo) ne sont téléchargés qu'une fois.
 * - appelApi(chemin, { methode, corps, jeton }) : appels réservés aux comptes (pas de copie de secours),
 *   avec le jeton dans l'en-tête Authorization.
 */
import { API_CONFIGUREE, API_URL, DOSSIER_SECOURS } from '../config'

const cache = new Map<string, Promise<unknown>>()

async function lireJson<T>(url: string): Promise<T> {
  const reponse = await fetch(url)
  if (!reponse.ok) throw new Error(`${url} : erreur ${reponse.status}`)
  return (await reponse.json()) as T
}

/**
 * Lit une donnée publique.
 * @param cheminApi chemin de la route, ex. "/api/donnees/incidence?maladie=grippe"
 * @param fichierSecours nom du fichier dans public/donnees/, ex. "incidence-grippe.json"
 */
export function lirePublic<T>(cheminApi: string, fichierSecours: string): Promise<T> {
  const cle = `${cheminApi}|${fichierSecours}`
  const enCache = cache.get(cle)
  if (enCache) return enCache as Promise<T>

  const secours = () => lireJson<T>(DOSSIER_SECOURS + fichierSecours)
  const promesse = API_CONFIGUREE ? lireJson<T>(API_URL + cheminApi).catch(secours) : secours()
  // En cas d'échec, on oublie la promesse pour pouvoir réessayer plus tard.
  promesse.catch(() => cache.delete(cle))
  cache.set(cle, promesse)
  return promesse
}

/** Lit un fichier qui n'existe qu'en statique dans public/donnees/ (ex. contours des régions), avec cache. */
export function lireFichier<T>(fichier: string): Promise<T> {
  const cle = `|${fichier}`
  const enCache = cache.get(cle)
  if (enCache) return enCache as Promise<T>
  const promesse = lireJson<T>(DOSSIER_SECOURS + fichier)
  promesse.catch(() => cache.delete(cle))
  cache.set(cle, promesse)
  return promesse
}

/** Vide le cache (utile dans les tests). */
export function viderCache(): void {
  cache.clear()
}

export class ErreurApi extends Error {
  readonly statut: number
  constructor(statut: number, message: string) {
    super(message)
    this.statut = statut
  }
}

interface OptionsAppel {
  methode?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  corps?: unknown
  jeton?: string | null
}

/** Appel à une route réservée aux comptes. Lève une ErreurApi si l'API répond par une erreur. */
export async function appelApi<T>(chemin: string, { methode = 'GET', corps, jeton }: OptionsAppel = {}): Promise<T> {
  if (!API_CONFIGUREE) throw new ErreurApi(0, "L'API n'est pas configurée (VITE_API_URL vide).")
  const entetes: Record<string, string> = {}
  if (corps !== undefined) entetes['Content-Type'] = 'application/json'
  if (jeton) entetes.Authorization = `Bearer ${jeton}`
  const reponse = await fetch(API_URL + chemin, {
    method: methode,
    headers: entetes,
    body: corps === undefined ? undefined : JSON.stringify(corps),
  })
  if (!reponse.ok) {
    let message = `Erreur ${reponse.status}`
    try {
      const detail = (await reponse.json()) as { detail?: unknown }
      if (typeof detail.detail === 'string') message = detail.detail
    } catch {
      // réponse sans JSON : on garde le message par défaut
    }
    throw new ErreurApi(reponse.status, message)
  }
  if (reponse.status === 204) return undefined as T
  return (await reponse.json()) as T
}
