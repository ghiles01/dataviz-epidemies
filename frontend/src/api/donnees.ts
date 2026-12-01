/**
 * Lectures publiques : une fonction par fichier de public/donnees/ (et par route de /api/donnees).
 * Chaque fonction passe par lirePublic : API si elle est configurée, copie JSON sinon, avec cache.
 */
import { lireFichier, lirePublic } from './client'
import type {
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
