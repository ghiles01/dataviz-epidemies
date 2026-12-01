/**
 * Registre des graphiques enregistrables comme analyse et insérables dans un article.
 *
 * Une analyse contient { typeGraphique, config } (docs/architecture.md, « Un graphique dans un article »).
 * Pour chaque typeGraphique, le registre sait :
 * - lire et vérifier la config venue de l'API (lireConfig : une config abîmée retombe sur les valeurs par défaut) ;
 * - la décrire en une ligne (« Comparateur · grippe · France ») ;
 * - recharger les données et renvoyer la fonction qui redessine le même graphique D3 (preparer).
 * Le lecteur d'un article voit donc exactement le graphique de l'analyste, interactif, pas une image figée.
 */
import {
  lireContoursRegions,
  lireCroisementsSaisons,
  lireIncidence,
  lireVaccinationRegions,
  lireVirusSaison,
  lireZones,
  MALADIES,
} from '../api/donnees'
import type { Maladie } from '../api/types'
import { dessinerCalendrier } from './calendrier'
import { dessinerComparateur } from './comparateurSaisons'
import { dessinerNuage, INDICATEURS_COUVERTURE, type IndicateurCouverture } from './nuageCroisement'
import { creerLienSurvol } from './survolLie'
import { dessinerVirusVaccin, preparerVirusVaccin } from './virusVaccin'

export type TypeGraphique = 'calendrier' | 'comparateur' | 'nuage_croisement' | 'virus_vaccin'

export interface ConfigCalendrier {
  maladie: Maladie
  zone: string
  /** Nom de la zone au moment de l'enregistrement, pour la description. */
  nomZone?: string
}
export interface ConfigComparateur {
  maladie: Maladie
  zone: string
  nomZone?: string
  saisonA: string
  saisonB: string
}
export interface ConfigNuage {
  indicateur: IndicateurCouverture
  saison: string
}
export type ConfigVirusVaccin = Record<string, never>

export interface ConfigsGraphiques {
  calendrier: ConfigCalendrier
  comparateur: ConfigComparateur
  nuage_croisement: ConfigNuage
  virus_vaccin: ConfigVirusVaccin
}

/** Fonction de dessin prête à l'emploi (données déjà chargées), à passer à <D3Graphique>. */
export type Dessin = (conteneur: HTMLElement) => () => void

interface Entree<C> {
  /** Nom du type de graphique, en tête de la description. */
  libelle: string
  lireConfig: (brute: Record<string, unknown>) => C
  decrire: (config: C) => string
  preparer: (config: C) => Promise<Dessin>
}

// --- Lecture prudente d'une config venue de l'API
function texte(brute: Record<string, unknown>, cle: string, defaut: string): string {
  const v = brute[cle]
  return typeof v === 'string' && v !== '' ? v : defaut
}
function maladie(brute: Record<string, unknown>): Maladie {
  const v = brute.maladie
  return MALADIES.some((m) => m.code === v) ? (v as Maladie) : 'grippe'
}
function nomMaladie(m: Maladie): string {
  return (MALADIES.find((x) => x.code === m)?.nom ?? m).toLowerCase()
}
async function nomZone(code: string): Promise<string> {
  if (code === 'FR') return 'France métropolitaine'
  const zones = await lireZones().catch(() => [])
  return zones.find((z) => z.code === code)?.nom ?? code
}
function texteZone(c: { zone: string; nomZone?: string }): string {
  return c.zone === 'FR' ? 'France' : c.nomZone ?? `région ${c.zone}`
}
function zoneEtNom(b: Record<string, unknown>) {
  const zone = texte(b, 'zone', 'FR')
  const nom = typeof b.nomZone === 'string' ? b.nomZone : undefined
  return nom ? { zone, nomZone: nom } : { zone }
}

const calendrier: Entree<ConfigCalendrier> = {
  libelle: 'Calendrier',
  lireConfig: (b) => ({ maladie: maladie(b), ...zoneEtNom(b) }),
  decrire: (c) => `Calendrier · ${nomMaladie(c.maladie)} · ${texteZone(c)}`,
  async preparer(c) {
    const [incidence, nom] = await Promise.all([lireIncidence(c.maladie), nomZone(c.zone)])
    const points = incidence.zones[c.zone] ?? []
    return (div) => dessinerCalendrier(div, points, { maladie: c.maladie, nomZone: nom })
  },
}

const comparateur: Entree<ConfigComparateur> = {
  libelle: 'Comparateur',
  lireConfig: (b) => ({
    maladie: maladie(b),
    ...zoneEtNom(b),
    saisonA: texte(b, 'saisonA', ''),
    saisonB: texte(b, 'saisonB', ''),
  }),
  decrire: (c) => `Comparateur · ${c.saisonA} vs ${c.saisonB} · ${nomMaladie(c.maladie)} · ${texteZone(c)}`,
  async preparer(c) {
    const incidence = await lireIncidence(c.maladie)
    const points = incidence.zones[c.zone] ?? []
    return (div) => dessinerComparateur(div, points, { maladie: c.maladie, saisonA: c.saisonA, saisonB: c.saisonB })
  },
}

const nuage: Entree<ConfigNuage> = {
  libelle: 'Nuage',
  lireConfig: (b) => ({
    indicateur: b.indicateur === 'couvMoins65Risque' ? 'couvMoins65Risque' : 'couv65plus',
    saison: texte(b, 'saison', ''),
  }),
  decrire: (c) => `Nuage · 13 régions · ${INDICATEURS_COUVERTURE[c.indicateur].libelleCourt} · ${c.saison}`,
  async preparer(c) {
    const [lignes, contours] = await Promise.all([lireVaccinationRegions(), lireContoursRegions()])
    const nomsRegions = new Map(contours.features.map((f) => [f.properties.code, f.properties.nom]))
    const saisons = [...new Set(lignes.map((l) => l.saison))].sort()
    const saison = saisons.includes(c.saison) ? c.saison : saisons[saisons.length - 1] ?? ''
    // Seul dans l'article : le survol n'allume que le nuage lui-même.
    const lien = creerLienSurvol()
    return (div) => dessinerNuage(div, lignes, { indicateur: c.indicateur, saison, nomsRegions, lien })
  },
}

const virusVaccin: Entree<ConfigVirusVaccin> = {
  libelle: 'Virus et vaccin',
  lireConfig: () => ({}),
  decrire: () => 'Virus et vaccin · France',
  async preparer() {
    const [lignes, virus] = await Promise.all([lireCroisementsSaisons(), lireVirusSaison()])
    const saisons = preparerVirusVaccin(lignes, virus)
    return (div) => dessinerVirusVaccin(div, saisons)
  },
}

export const REGISTRE: { [T in TypeGraphique]: Entree<ConfigsGraphiques[T]> } = {
  calendrier,
  comparateur,
  nuage_croisement: nuage,
  virus_vaccin: virusVaccin,
}

export function estTypeGraphique(type: string): type is TypeGraphique {
  return Object.hasOwn(REGISTRE, type)
}

/** Description d'une analyse en une ligne (« Nuage · 13 régions · 65 ans et plus · 2024-25 »). */
export function decrireAnalyse(typeGraphique: string, config: Record<string, unknown>): string {
  if (!estTypeGraphique(typeGraphique)) return `Graphique inconnu (${typeGraphique})`
  const entree = REGISTRE[typeGraphique] as Entree<unknown>
  return entree.decrire(entree.lireConfig(config))
}

/** Charge les données d'une analyse et renvoie sa fonction de dessin. */
export function preparerAnalyse(typeGraphique: string, config: Record<string, unknown>): Promise<Dessin> {
  if (!estTypeGraphique(typeGraphique)) return Promise.reject(new Error(`Type de graphique inconnu : ${typeGraphique}`))
  const entree = REGISTRE[typeGraphique] as Entree<unknown>
  return entree.preparer(entree.lireConfig(config))
}
