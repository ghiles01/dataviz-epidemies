/**
 * Formats JSON des données publiques (camelCase), identiques dans l'API et dans la copie de secours
 * frontend/public/donnees/ (voir docs/donnees.md et le guide § 5).
 *
 * Conventions :
 * - saison : de la semaine ISO 35 à la semaine 34 de l'année suivante, notée "2025-26" ;
 * - semaine : entier AAAASS (semaine ISO), ex. 202603 ;
 * - rang : position de la semaine dans sa saison, 0 = semaine 35 ;
 * - zone : "FR" ou code INSEE d'une des 13 régions ;
 * - null : valeur manquante (à afficher en gris, jamais comme 0).
 */

import type { FeatureCollection, Geometry } from 'geojson'

export type Maladie = 'grippe' | 'gastro' | 'varicelle'

/** zones.json */
export interface Zone {
  code: string
  nom: string
  niveau: 'pays' | 'region'
}

/** Une semaine d'une série d'incidence. */
export interface PointIncidence {
  semaine: number
  saison: string
  rang: number
  /** Cas pour 100 000 habitants (estimation). */
  taux100k: number | null
  /** Intervalle de confiance à 95 %. */
  taux100kBas: number | null
  taux100kHaut: number | null
}

/** incidence-{maladie}.json : une série par zone. */
export interface Incidence {
  maladie: Maladie
  zones: Record<string, PointIncidence[]>
}

/** indicateurs-saison.json */
export interface IndicateurSaison {
  maladie: Maladie
  zone: string
  saison: string
  taux100kPic: number | null
  semainePic: number | null
  rangPic: number | null
  cumul100k: number | null
  nbSemaines: number
  /** false pour la saison en cours ou une saison incomplète : à exclure des classements. */
  complete: boolean
}

/** vaccination-regions.json : 13 régions × saisons 2016-17 → 2025-26. */
export interface VaccinationRegion {
  zone: string
  saison: string
  couv65plus: number | null
  couvMoins65Risque: number | null
  grippeTaux100kPic: number | null
}

export type SousTypeDominant = 'H1N1' | 'H3N2' | 'B'

/** virus-saison.json (OMS FluNet, France). */
export interface VirusSaison {
  saison: string
  h1n1: number
  h3n2: number
  aNonSousType: number
  b: number
  total: number
  partH1n1: number | null
  partH3n2: number | null
  partB: number | null
  /** null quand moins de 100 virus sont typés dans la saison. */
  dominant: SousTypeDominant | null
}

/** souches-vaccinales.json */
export interface SoucheVaccinale {
  saison: string
  sousType: 'H1N1' | 'H3N2' | 'B_Victoria' | 'B_Yamagata'
  souche: string
}

/** croisements-saisons.json : une ligne par saison complète (grippe, France). */
export interface LigneSaison {
  saison: string
  taux100kPic: number | null
  semainePic: number | null
  cumul100k: number | null
  couv65plus: number | null
  couvMoins65Risque: number | null
  partH1n1: number | null
  partH3n2: number | null
  partB: number | null
  dominant: SousTypeDominant | null
  soucheH3n2Changee: boolean | null
  /** Efficacité du vaccin (estimation américaine du CDC, utilisée comme approximation). */
  efficacite: number | null
  efficaciteBas: number | null
  efficaciteHaut: number | null
  apresRupture2020: boolean
}

/** regions.geojson : contours des 13 régions, propriétés code INSEE et nom. */
export interface ProprietesRegion {
  code: string
  nom: string
}
export type ContoursRegions = FeatureCollection<Geometry, ProprietesRegion>

export type StatutArticle = 'brouillon' | 'soumis' | 'publie' | 'refuse' | 'cache'

/** Graphique enregistré par un analyste : le type de graphique et ses réglages (voir charts/registre.ts). */
export interface Analyse {
  id: number
  titre: string
  typeGraphique: string
  config: Record<string, unknown>
  auteurId: number
  creeLe: string
}

/** Article tel que renvoyé par l'API (GET /api/articles : articles publiés ; /api/redaction/articles : rédaction). */
export interface Article {
  id: number
  titre: string
  chapeau: string
  texte: string
  statut: StatutArticle
  analyseId: number | null
  /** Analyse liée (graphique principal), pour redessiner son graphique dans l'article. */
  analyse: Analyse | null
  /** Graphique principal puis graphiques insérés dans le texte avec « [graphique:N] » (absent avec une API ancienne). */
  analyses?: Analyse[]
  auteurId: number
  auteurNom: string
  commentaireAdmin: string | null
  creeLe: string
  modifieLe: string
  publieLe: string | null
}

export type Role = 'analyste' | 'admin'

/** Compte connecté (GET /api/auth/moi). */
export interface Utilisateur {
  id: number
  email: string
  nom: string
  role: Role
}

/** Réponse de POST /api/auth/connexion. */
export interface ReponseConnexion {
  jeton: string
  utilisateur: Utilisateur
}
