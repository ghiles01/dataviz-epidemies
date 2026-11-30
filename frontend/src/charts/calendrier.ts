/**
 * Calendrier des épidémies (maquette 1) : une ligne par saison, une colonne par semaine,
 * couleur = taux pour 100 000 habitants, par seuils.
 *
 * Interactions : survol d'une case → info-bulle (saison, semaine, taux, IC 95 %) ;
 * clic sur une ligne → `auClicSaison(saison)` (servira à ouvrir le comparateur de saisons).
 * La rupture de méthode de mars 2020 est tracée en pointillés sur la grippe.
 */
import * as d3 from 'd3'
import type { Maladie, PointIncidence } from '../api/types'
import { formatDateCourte, formatEntier, formatMois, lundiDeSemaine, lundiSemaineIso } from './format'

/** Échelle séquentielle bleue de la charte, du clair au foncé (7 classes). */
export const COULEURS_SEQUENTIELLES = ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b']
export const COULEUR_MANQUANTE = '#f0efec'

/**
 * Seuils des classes (cas pour 100 000 hab.). Ceux de la charte (50 → 1 600) conviennent à la grippe et à la
 * gastro ; la varicelle dépasse rarement 60 : on garde la même progression (×2) en partant de 5.
 */
export const SEUILS_CALENDRIER: Record<Maladie, number[]> = {
  grippe: [50, 100, 200, 400, 800, 1600],
  gastro: [50, 100, 200, 400, 800, 1600],
  varicelle: [5, 10, 20, 40, 80, 160],
}

const NOMS_MALADIES: Record<Maladie, string> = { grippe: 'Grippe', gastro: 'Gastro', varicelle: 'Varicelle' }

/** Semaine ISO de la rupture : depuis mars 2020, la grippe est estimée via l'indicateur IRA. */
export const SEMAINE_RUPTURE_2020 = 202012

/** Nombre de colonnes : rang 0 (semaine 35) à 52 (semaine 34, ou 53 les années à 53 semaines). */
const NB_COLONNES = 53

/** Rang (0 = semaine 35) d'une semaine AAAASS dans sa saison. */
export function rangDansSaison(semaine: number): number {
  const annee = Math.floor(semaine / 100)
  const debutAnnee = semaine % 100 >= 35 ? annee : annee - 1
  const debut = lundiSemaineIso(debutAnnee, 35)
  return Math.round((lundiDeSemaine(semaine).getTime() - debut.getTime()) / (7 * 86_400_000))
}

/** Saison "AAAA-AA" qui contient une semaine AAAASS. */
export function saisonDeSemaine(semaine: number): string {
  const annee = Math.floor(semaine / 100)
  const debut = semaine % 100 >= 35 ? annee : annee - 1
  return `${debut}-${String((debut + 1) % 100).padStart(2, '0')}`
}

/** Position des débuts de mois (en rang, fractionnaire) pour l'axe du haut / du bas : sept. → août. */
export function debutsDeMois(): { rang: number; libelle: string }[] {
  // Saison de référence : 2023-24 (la position des mois varie de moins d'une semaine d'une année à l'autre).
  const debut = lundiSemaineIso(2023, 35).getTime()
  return d3.range(12).map((i) => {
    const date = new Date(Date.UTC(2023, 8 + i, 1))
    return { rang: (date.getTime() - debut) / (7 * 86_400_000), libelle: formatMois(date) }
  })
}

/** Libellés de la légende, un par classe : « < 50 », « 50 », …, « ≥ 1 600 ». */
export function libellesLegende(seuils: number[]): string[] {
  return [
    `< ${formatEntier(seuils[0])}`,
    ...seuils.slice(0, -1).map((s) => formatEntier(s)),
    `≥ ${formatEntier(seuils[seuils.length - 1])}`,
  ]
}

export interface Calendrier {
  /** Saisons présentes, dans l'ordre chronologique. */
  saisons: string[]
  /** Points groupés par saison. */
  parSaison: Map<string, PointIncidence[]>
  /** Taux maximal de chaque saison. */
  picParSaison: Map<string, number>
  /** Semaine du taux le plus haut de toute la série (null si aucune valeur). */
  picGlobal: PointIncidence | null
}

/** Regroupe une série hebdomadaire par saison et repère les pics. */
export function preparerCalendrier(points: PointIncidence[]): Calendrier {
  const parSaison = d3.group(points, (p) => p.saison)
  const saisons = [...parSaison.keys()].sort()
  const picParSaison = new Map<string, number>()
  for (const [saison, semaines] of parSaison) {
    const pic = d3.max(semaines, (p) => p.taux100k ?? undefined)
    if (pic !== undefined) picParSaison.set(saison, pic)
  }
  const avecValeur = points.filter((p) => p.taux100k !== null)
  const picGlobal = avecValeur.length ? d3.greatest(avecValeur, (p) => p.taux100k as number) ?? null : null
  return { saisons, parSaison, picParSaison, picGlobal }
}

export interface OptionsCalendrier {
  maladie: Maladie
  /** Nom de la zone affichée (« France métropolitaine », « Bretagne »…). */
  nomZone: string
  /** Appelée au clic sur une ligne (ouvre la saison dans le comparateur). */
  auClicSaison?: (saison: string) => void
  /** Saisons signalées par un trait de couleur à gauche de leur ligne (saisons du comparateur). */
  saisonsMarquees?: { saison: string; couleur: string }[]
}

const MARGE = { haut: 6, droite: 8, bas: 74, gauche: 64 }
const HAUTEUR_LIGNE = 16
const ESPACE = 2

/** Dessine le calendrier dans `conteneur` et renvoie la fonction de nettoyage. */
export function dessinerCalendrier(
  conteneur: HTMLElement,
  points: PointIncidence[],
  options: OptionsCalendrier,
): () => void {
  const { maladie, nomZone, auClicSaison, saisonsMarquees = [] } = options
  const { saisons, parSaison, picParSaison, picGlobal } = preparerCalendrier(points)
  const seuils = SEUILS_CALENDRIER[maladie]
  const couleur = d3.scaleThreshold<number, string>().domain(seuils).range(COULEURS_SEQUENTIELLES)

  // En dessous de 600 px les cases deviennent illisibles : le cadre défile alors horizontalement.
  const largeur = Math.max(conteneur.clientWidth, 600)
  const largeurUtile = largeur - MARGE.gauche - MARGE.droite
  const hauteurUtile = saisons.length * HAUTEUR_LIGNE
  const hauteur = hauteurUtile + MARGE.haut + MARGE.bas

  const x = d3.scaleLinear().domain([0, NB_COLONNES]).range([0, largeurUtile])
  const y = d3.scaleBand<string>().domain(saisons).range([0, hauteurUtile])
  const largeurCase = Math.max(1, x(1) - x(0) - ESPACE)
  const hauteurCase = HAUTEUR_LIGNE - ESPACE
  const arrondi = Math.min(3, largeurCase / 3)

  const svg = d3
    .select(conteneur)
    .append('svg')
    .attr('class', 'calendrier')
    .attr('width', largeur)
    .attr('height', hauteur)
    .attr('viewBox', `0 0 ${largeur} ${hauteur}`)
    .attr('role', 'img')
    .attr(
      'aria-label',
      `Calendrier ${NOMS_MALADIES[maladie].toLowerCase()} (${nomZone}) : une ligne par saison de ${saisons[0]} à ` +
        `${saisons[saisons.length - 1]}, une case par semaine, couleur selon le taux pour 100 000 habitants.`,
    )

  const zone = svg.append('g').attr('transform', `translate(${MARGE.gauche},${MARGE.haut})`)

  // --- Libellés des saisons (une sur trois environ, plus la dernière) ---
  const pas = Math.ceil(44 / HAUTEUR_LIGNE)
  const libelles = saisons.filter((_, i) => i % pas === 0 || (i === saisons.length - 1 && i % pas >= 2))
  zone
    .append('g')
    .attr('class', 'axe-saisons')
    .selectAll('text')
    .data(libelles)
    .join('text')
    .attr('x', -12)
    .attr('y', (s) => (y(s) ?? 0) + hauteurCase / 2)
    .attr('dy', '0.35em')
    .attr('text-anchor', 'end')
    .text((s) => s)

  // --- Saisons marquées (trait de couleur entre les libellés et les cases) ---
  zone
    .append('g')
    .selectAll('rect')
    .data(saisonsMarquees.filter((m) => y(m.saison) !== undefined))
    .join('rect')
    .attr('x', -6)
    .attr('y', (m) => y(m.saison) ?? 0)
    .attr('width', 4)
    .attr('height', hauteurCase)
    .attr('rx', 2)
    .attr('fill', (m) => m.couleur)

  // --- Cases ---
  const lignes = zone
    .append('g')
    .selectAll<SVGGElement, string>('g')
    .data(saisons)
    .join('g')
    .attr('class', 'ligne-saison')
    .attr('transform', (s) => `translate(0,${y(s)})`)
    .style('cursor', auClicSaison ? 'pointer' : 'default')
    .on('click', (_, s) => auClicSaison?.(s))

  lignes
    .selectAll('rect')
    .data((s) => parSaison.get(s) ?? [])
    .join('rect')
    .attr('x', (p) => x(p.rang) + ESPACE / 2)
    .attr('width', largeurCase)
    .attr('height', hauteurCase)
    .attr('rx', arrondi)
    .attr('fill', (p) => (p.taux100k === null ? COULEUR_MANQUANTE : couleur(p.taux100k)))
    .on('mouseenter', (evenement: MouseEvent, p) => afficherInfo(evenement, p))
    .on('mousemove', (evenement: MouseEvent) => placerInfo(evenement))
    .on('mouseleave', masquerInfo)

  // --- Rupture de mars 2020 (grippe seulement) ---
  const saisonRupture = saisonDeSemaine(SEMAINE_RUPTURE_2020)
  const yRupture = y(saisonRupture)
  if (maladie === 'grippe' && yRupture !== undefined) {
    // Ligne en escalier : les semaines avant la rupture sont au-dessus, celles d'après au-dessous.
    const xr = x(rangDansSaison(SEMAINE_RUPTURE_2020))
    const haut = yRupture - ESPACE / 2
    const bas = yRupture + HAUTEUR_LIGNE - ESPACE / 2
    const groupe = zone.append('g').attr('class', 'rupture')
    groupe
      .append('path')
      .attr('d', `M${-4},${bas}H${xr}V${haut}H${largeurUtile}`)
      .attr('fill', 'none')
      .attr('stroke', '#0b0b0b')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4 3')
    groupe
      .append('text')
      .attr('class', 'texte-halo')
      .attr('x', largeurUtile)
      .attr('y', haut - 4)
      .attr('text-anchor', 'end')
      .text("mars 2020 : grippe estimée via l'indicateur IRA")
  }

  // --- Case survolée ---
  const contour = zone
    .append('rect')
    .attr('class', 'case-survolee')
    .attr('width', largeurCase + 2)
    .attr('height', hauteurCase + 2)
    .attr('rx', arrondi + 1)
    .attr('fill', 'none')
    .attr('stroke', '#0b0b0b')
    .attr('stroke-width', 2)
    .attr('pointer-events', 'none')
    .style('display', 'none')

  // --- Axe des mois ---
  const axeMois = zone.append('g').attr('class', 'axe-mois').attr('transform', `translate(0,${hauteurUtile + 4})`)
  axeMois
    .append('line')
    .attr('x2', largeurUtile)
    .attr('stroke', 'var(--axe)')
  const mois = axeMois
    .selectAll('g')
    .data(debutsDeMois())
    .join('g')
    .attr('transform', (m) => `translate(${x(m.rang)},0)`)
  mois.append('line').attr('y2', 5).attr('stroke', 'var(--axe)')
  mois
    .append('text')
    .attr('x', 4)
    .attr('y', 18)
    .text((m) => m.libelle)

  // --- Légende ---
  const legende = svg.append('g').attr('class', 'legende').attr('transform', `translate(${MARGE.gauche},${hauteur - 34})`)
  const titreLegende = legende.append('text').attr('y', 11).text('Cas pour 100 000 hab. :')
  const debutCases = (titreLegende.node()?.getComputedTextLength() || 150) + 12
  const largeurClasse = Math.max(28, Math.min(88, (largeurUtile - debutCases - 120) / (COULEURS_SEQUENTIELLES.length + 1)))
  const classes = legende
    .selectAll('g.classe')
    .data(libellesLegende(seuils))
    .join('g')
    .attr('class', 'classe')
    .attr('transform', (_, i) => `translate(${debutCases + i * largeurClasse},0)`)
  classes
    .append('rect')
    .attr('width', largeurClasse - 4)
    .attr('height', 14)
    .attr('rx', 2)
    .attr('fill', (_, i) => COULEURS_SEQUENTIELLES[i])
  classes
    .append('text')
    .attr('y', 30)
    .text((t) => t)
  const manquante = legende
    .append('g')
    .attr('transform', `translate(${debutCases + COULEURS_SEQUENTIELLES.length * largeurClasse + 12},0)`)
  manquante.append('rect').attr('width', 24).attr('height', 14).attr('rx', 2).attr('fill', COULEUR_MANQUANTE)
  manquante.append('text').attr('x', 30).attr('y', 11).text('pas de donnée')

  // --- Info-bulle ---
  const info = d3.select(conteneur).append('div').attr('class', 'info-bulle').attr('role', 'status').style('display', 'none')

  function afficherInfo(evenement: MouseEvent, p: PointIncidence) {
    contour
      .attr('x', x(p.rang) + ESPACE / 2 - 1)
      .attr('y', (y(p.saison) ?? 0) - 1)
      .style('display', null)

    const lundi = lundiDeSemaine(p.semaine)
    let remarque = ''
    if (p.taux100k !== null && picGlobal && p.semaine === picGlobal.semaine) {
      remarque = `Pic le plus haut depuis ${saisons[0].slice(0, 4)}`
    } else if (p.taux100k !== null && p.taux100k === picParSaison.get(p.saison)) {
      remarque = 'Pic de la saison'
    }
    const intervalle =
      p.taux100kBas !== null && p.taux100kHaut !== null
        ? `IC 95 % : ${formatEntier(p.taux100kBas)} à ${formatEntier(p.taux100kHaut)}`
        : ''

    info.selectAll('*').remove()
    info.append('div').attr('class', 'titre').text(`${NOMS_MALADIES[maladie]} · hiver ${p.saison}`)
    info.append('div').text(`Semaine du ${formatDateCourte(lundi)}`)
    const taux = info.append('div')
    if (p.taux100k === null) {
      taux.text('Pas de donnée cette semaine')
    } else {
      taux.append('strong').text(formatEntier(p.taux100k))
      taux.append('span').text(' cas pour 100 000 hab.')
    }
    if (intervalle) info.append('div').attr('class', 'secondaire').text(intervalle)
    if (nomZone) info.append('div').attr('class', 'secondaire').text(nomZone)
    if (remarque) info.append('div').attr('class', 'secondaire').text(remarque)
    info.style('display', null)
    placerInfo(evenement)
  }

  function placerInfo(evenement: MouseEvent) {
    const [px, py] = d3.pointer(evenement, conteneur)
    const noeud = info.node()
    if (!noeud) return
    const l = noeud.offsetWidth
    const h = noeud.offsetHeight
    const gauche = px + 16 + l > largeur ? px - 16 - l : px + 16
    const haut = Math.min(Math.max(0, py - h / 2), hauteur - h)
    info.style('left', `${gauche}px`).style('top', `${haut}px`)
  }

  function masquerInfo() {
    contour.style('display', 'none')
    info.style('display', 'none')
  }

  return () => {
    svg.remove()
    info.remove()
  }
}
