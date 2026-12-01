/**
 * Carte des 13 régions (maquette 3, tâche T2) : couleur = couverture vaccinale de la saison choisie.
 * Survol d'une région → contour orange, info-bulle, et point allumé dans le nuage (survol lié).
 */
import * as d3 from 'd3'
import type { Feature, Geometry } from 'geojson'
import type { ContoursRegions, ProprietesRegion, VaccinationRegion } from '../api/types'
import { COULEUR_MANQUANTE, COULEURS_SEQUENTIELLES } from './calendrier'
import { formatEntier } from './format'
import { COULEUR_SURVOL, formatCouverture, INDICATEURS_COUVERTURE, type IndicateurCouverture } from './nuageCroisement'
import type { LienSurvol } from './survolLie'

/** Libellés de la légende de la carte : « < 50 % », « 50 », …, « ≥ 60 % ». */
export function libellesLegendeCarte(seuils: number[]): string[] {
  return [`< ${seuils[0]} %`, ...seuils.slice(0, -1).map(String), `≥ ${seuils[seuils.length - 1]} %`]
}

export interface OptionsCarte {
  indicateur: IndicateurCouverture
  saison: string
  lien: LienSurvol
}

export function dessinerCarte(
  conteneur: HTMLElement,
  contours: ContoursRegions,
  lignes: VaccinationRegion[],
  options: OptionsCarte,
): () => void {
  const { indicateur, saison, lien } = options
  const { seuils } = INDICATEURS_COUVERTURE[indicateur]
  const couleur = d3.scaleThreshold<number, string>().domain(seuils).range(COULEURS_SEQUENTIELLES)
  const parRegion = new Map(lignes.filter((l) => l.saison === saison).map((l) => [l.zone, l]))

  const largeur = Math.max(conteneur.clientWidth, 280)
  const hauteurCarte = Math.round(largeur * 0.95)
  const hauteur = hauteurCarte + 56

  // Projection conique conforme de Lambert, comme les cartes officielles de la France.
  const projection = d3
    .geoConicConformal()
    .parallels([44, 49])
    .rotate([-3, 0])
    .fitExtent(
      [
        [8, 8],
        [largeur - 8, hauteurCarte - 8],
      ],
      contours,
    )
  const chemin = d3.geoPath(projection)

  const svg = d3
    .select(conteneur)
    .append('svg')
    .attr('class', 'carte')
    // Le dessin s'adapte à la largeur du cadre (viewBox + largeur 100 % en CSS) : jamais de débordement.
    .attr('viewBox', `0 0 ${largeur} ${hauteur}`)
    .attr('role', 'img')
    .attr('aria-label', `Carte des 13 régions colorées selon la ${INDICATEURS_COUVERTURE[indicateur].libelle.toLowerCase()}, saison ${saison}.`)

  const regions = svg
    .append('g')
    .selectAll<SVGPathElement, Feature<Geometry, ProprietesRegion>>('path')
    .data(contours.features)
    .join('path')
    .attr('d', chemin)
    .attr('fill', (f) => {
      const v = parRegion.get(f.properties.code)?.[indicateur]
      return v === null || v === undefined ? COULEUR_MANQUANTE : couleur(v)
    })
    .attr('stroke', '#fff')
    .attr('stroke-width', 1)
    .attr('stroke-linejoin', 'round')
    .style('cursor', 'pointer')
    .on('mouseenter', (evenement: MouseEvent, f) => {
      lien.emettre(f.properties.code)
      afficherInfo(evenement, f)
    })
    .on('mousemove', (evenement: MouseEvent, f) => afficherInfo(evenement, f))
    .on('mouseleave', () => {
      lien.emettre(null)
      info.style('display', 'none')
    })

  const contour = svg
    .append('path')
    .attr('fill', 'none')
    .attr('stroke', COULEUR_SURVOL)
    .attr('stroke-width', 3)
    .attr('stroke-linejoin', 'round')
    .attr('pointer-events', 'none')

  // --- Légende ---
  const legende = svg.append('g').attr('transform', `translate(8,${hauteurCarte + 14})`)
  const largeurClasse = (largeur - 16) / COULEURS_SEQUENTIELLES.length
  const classes = legende
    .selectAll('g')
    .data(libellesLegendeCarte(seuils))
    .join('g')
    .attr('transform', (_, i) => `translate(${i * largeurClasse},0)`)
  classes
    .append('rect')
    .attr('width', largeurClasse - 4)
    .attr('height', 12)
    .attr('rx', 2)
    .attr('fill', (_, i) => COULEURS_SEQUENTIELLES[i])
  classes
    .append('text')
    .attr('y', 28)
    .text((t) => t)

  // --- Info-bulle et survol lié ---
  const info = d3.select(conteneur).append('div').attr('class', 'info-bulle').attr('role', 'status').style('display', 'none')
  function afficherInfo(evenement: MouseEvent, f: Feature<Geometry, ProprietesRegion>) {
    const l = parRegion.get(f.properties.code)
    info.selectAll('*').remove()
    info.append('div').attr('class', 'titre').text(`${f.properties.nom} · ${saison}`)
    const v = l?.[indicateur]
    info.append('div').text(`Couverture : ${v === null || v === undefined ? 'pas de donnée' : formatCouverture(v)}`)
    if (l?.grippeTaux100kPic !== null && l?.grippeTaux100kPic !== undefined) {
      const pic = info.append('div')
      pic.append('span').text('Pic de grippe : ')
      pic.append('strong').text(formatEntier(l.grippeTaux100kPic))
      pic.append('span').text(' cas pour 100 000 hab.')
    }
    info.style('display', null)
    const [cx, cy] = d3.pointer(evenement, conteneur)
    const noeud = info.node() as HTMLDivElement
    const gauche = cx + 16 + noeud.offsetWidth > conteneur.clientWidth ? cx - 16 - noeud.offsetWidth : cx + 16
    info.style('left', `${gauche}px`).style('top', `${Math.max(0, cy - noeud.offsetHeight - 8)}px`)
  }

  const desabonner = lien.abonner((code) => {
    const f = contours.features.find((r) => r.properties.code === code)
    contour.attr('d', f ? chemin(f) : null)
    regions.attr('aria-current', (r) => (r.properties.code === code ? 'true' : null))
  })

  return () => {
    desabonner()
    svg.remove()
    info.remove()
  }
}
