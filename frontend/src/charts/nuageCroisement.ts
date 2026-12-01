/**
 * Nuage de points couverture vaccinale ↔ pic de grippe, une région par point (maquette 3, tâche T2).
 *
 * Points gris : toutes les saisons ; points bleus : la saison choisie ; point orange : la région survolée
 * (ici ou sur la carte, via le survol lié). Le coefficient de Pearson de la saison est affiché avec le rappel
 * « Corrélation n'est pas causalité ».
 */
import * as d3 from 'd3'
import type { VaccinationRegion } from '../api/types'
import { formatEntier } from './format'
import type { LienSurvol } from './survolLie'

export type IndicateurCouverture = 'couv65plus' | 'couvMoins65Risque'

export const INDICATEURS_COUVERTURE: Record<
  IndicateurCouverture,
  { libelle: string; libelleCourt: string; seuils: number[] }
> = {
  // Seuils de la charte pour les 65 ans et plus ; les moins de 65 ans à risque sont vaccinés deux fois moins.
  couv65plus: { libelle: 'Couverture vaccinale des 65 ans et plus', libelleCourt: '65 ans et plus', seuils: [50, 52, 54, 56, 58, 60] },
  couvMoins65Risque: {
    libelle: 'Couverture vaccinale des moins de 65 ans à risque',
    libelleCourt: 'Moins de 65 ans à risque',
    seuils: [20, 24, 28, 32, 36, 40],
  },
}

export const COULEUR_SAISON = '#2a78d6'
export const COULEUR_SURVOL = '#eb6834'
export const COULEUR_AUTRES = '#c9c8c2'

/** Coefficient de corrélation de Pearson (null s'il y a moins de 3 points ou une variable constante). */
export function pearson(points: [number, number][]): number | null {
  if (points.length < 3) return null
  const mx = d3.mean(points, (p) => p[0]) as number
  const my = d3.mean(points, (p) => p[1]) as number
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (const [x, y] of points) {
    sxy += (x - mx) * (y - my)
    sxx += (x - mx) ** 2
    syy += (y - my) ** 2
  }
  return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy)
}

/** Couples (couverture, pic) d'une saison, sans les valeurs manquantes. */
export function couplesSaison(lignes: VaccinationRegion[], indicateur: IndicateurCouverture, saison: string) {
  return lignes.filter(
    (l): l is VaccinationRegion & Record<IndicateurCouverture | 'grippeTaux100kPic', number> =>
      l.saison === saison && l[indicateur] !== null && l.grippeTaux100kPic !== null,
  )
}

const formatCoefficient = d3.formatLocale({ decimal: ',', thousands: ' ', grouping: [3], currency: ['', ''], minus: '−' }).format('.2f')
export function texteCoefficient(r: number | null): string {
  return r === null ? 'r non calculable' : `r = ${formatCoefficient(r)}`
}

export function formatCouverture(v: number): string {
  return `${String(v).replace('.', ',')} %`
}

export interface OptionsNuage {
  indicateur: IndicateurCouverture
  saison: string
  nomsRegions: Map<string, string>
  lien: LienSurvol
}

const MARGE = { haut: 48, droite: 16, bas: 76, gauche: 56 }

export function dessinerNuage(conteneur: HTMLElement, lignes: VaccinationRegion[], options: OptionsNuage): () => void {
  const { indicateur, saison, nomsRegions, lien } = options
  const toutes = lignes.filter((l) => l[indicateur] !== null && l.grippeTaux100kPic !== null)
  const saisonChoisie = couplesSaison(lignes, indicateur, saison)
  const r = pearson(saisonChoisie.map((l) => [l[indicateur], l.grippeTaux100kPic]))

  const largeur = Math.max(conteneur.clientWidth, 300)
  const hauteur = Math.round(Math.min(500, Math.max(360, largeur * 0.9)))
  const largeurUtile = largeur - MARGE.gauche - MARGE.droite
  const hauteurUtile = hauteur - MARGE.haut - MARGE.bas

  const x = d3
    .scaleLinear()
    .domain(d3.extent(toutes, (l) => l[indicateur] as number) as [number, number])
    .nice()
    .range([0, largeurUtile])
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(toutes, (l) => l.grippeTaux100kPic as number) ?? 1])
    .nice()
    .range([hauteurUtile, 0])

  const svg = d3
    .select(conteneur)
    .append('svg')
    .attr('class', 'nuage')
    // Le dessin s'adapte à la largeur du cadre (viewBox + largeur 100 % en CSS) : jamais de débordement.
    .attr('viewBox', `0 0 ${largeur} ${hauteur}`)
    .attr('role', 'img')
    .attr(
      'aria-label',
      `Nuage de points : ${INDICATEURS_COUVERTURE[indicateur].libelle.toLowerCase()} en abscisse, pic de grippe en ` +
        `ordonnée, une région par point ; saison ${saison} en bleu, ${texteCoefficient(r)}.`,
    )
  const zone = svg.append('g').attr('transform', `translate(${MARGE.gauche},${MARGE.haut})`)

  // --- Coefficient ---
  svg
    .append('text')
    .attr('x', largeur - MARGE.droite)
    .attr('y', 16)
    .attr('text-anchor', 'end')
    .attr('class', 'texte-fort')
    .text(`${texteCoefficient(r)} (${saisonChoisie.length} régions, ${saison})`)
  svg
    .append('text')
    .attr('x', largeur - MARGE.droite)
    .attr('y', 34)
    .attr('text-anchor', 'end')
    .text("Corrélation n'est pas causalité")

  // --- Axes et grille ---
  const graduationsY = y.ticks(5)
  zone
    .append('g')
    .selectAll('line')
    .data(graduationsY)
    .join('line')
    .attr('x2', largeurUtile)
    .attr('y1', (v) => y(v))
    .attr('y2', (v) => y(v))
    .attr('stroke', (v) => (v === 0 ? 'var(--axe)' : 'var(--grille)'))
  zone
    .append('g')
    .selectAll('text')
    .data(graduationsY)
    .join('text')
    .attr('x', -8)
    .attr('y', (v) => y(v))
    .attr('dy', '0.35em')
    .attr('text-anchor', 'end')
    .text((v) => formatEntier(v))
  const axeX = zone.append('g').attr('transform', `translate(0,${hauteurUtile})`)
  const graduationsX = axeX
    .selectAll('g')
    .data(x.ticks(largeurUtile < 400 ? 4 : 6))
    .join('g')
    .attr('transform', (v) => `translate(${x(v)},0)`)
  graduationsX.append('line').attr('y2', 5).attr('stroke', 'var(--axe)')
  graduationsX
    .append('text')
    .attr('y', 20)
    .attr('text-anchor', 'middle')
    .text((v) => `${v} %`)
  zone
    .append('text')
    .attr('x', largeurUtile / 2)
    .attr('y', hauteurUtile + 42)
    .attr('text-anchor', 'middle')
    .text(INDICATEURS_COUVERTURE[indicateur].libelle)
  zone
    .append('text')
    .attr('transform', `translate(${-44},${hauteurUtile / 2}) rotate(-90)`)
    .attr('text-anchor', 'middle')
    .text('Pic de grippe (cas pour 100 000 hab.)')

  // --- Points ---
  zone
    .append('g')
    .attr('pointer-events', 'none')
    .selectAll('circle')
    .data(toutes.filter((l) => l.saison !== saison))
    .join('circle')
    .attr('cx', (l) => x(l[indicateur] as number))
    .attr('cy', (l) => y(l.grippeTaux100kPic as number))
    .attr('r', 3.5)
    .attr('fill', COULEUR_AUTRES)

  const points = zone
    .append('g')
    .selectAll<SVGCircleElement, (typeof saisonChoisie)[number]>('circle')
    .data(saisonChoisie)
    .join('circle')
    .attr('cx', (l) => x(l[indicateur]))
    .attr('cy', (l) => y(l.grippeTaux100kPic))
    .attr('r', 6)
    .attr('fill', COULEUR_SAISON)
    .attr('stroke', '#fff')
    .attr('stroke-width', 1.5)
    .style('cursor', 'pointer')
    .on('mouseenter', (evenement: MouseEvent, l) => {
      lien.emettre(l.zone)
      afficherInfo(evenement, l)
    })
    .on('mouseleave', () => {
      lien.emettre(null)
      info.style('display', 'none')
    })

  const etiquette = zone.append('text').attr('class', 'texte-halo texte-fort').attr('pointer-events', 'none')

  // --- Légende ---
  // Légende sous le titre de l'axe horizontal
  const legende = svg.append('g').attr('transform', `translate(${MARGE.gauche},${hauteur - 10})`)
  const entrees = [
    { texte: saison, couleur: COULEUR_SAISON, r: 6 },
    { texte: 'autres saisons', couleur: COULEUR_AUTRES, r: 3.5 },
    { texte: 'région survolée', couleur: COULEUR_SURVOL, r: 6 },
  ]
  let decalage = 0
  for (const e of entrees) {
    const g = legende.append('g').attr('transform', `translate(${decalage},0)`)
    g.append('circle').attr('cx', 6).attr('r', e.r).attr('fill', e.couleur)
    const t = g.append('text').attr('x', 16).attr('dy', '0.35em').text(e.texte)
    decalage += 16 + (t.node()?.getComputedTextLength() || 80) + 14
  }
  if (largeur < 420) legende.attr('transform', `translate(4,${hauteur - 10})`)

  // --- Info-bulle et survol lié ---
  const info = d3.select(conteneur).append('div').attr('class', 'info-bulle').attr('role', 'status').style('display', 'none')
  function afficherInfo(evenement: MouseEvent, l: (typeof saisonChoisie)[number]) {
    info.selectAll('*').remove()
    info.append('div').attr('class', 'titre').text(`${nomsRegions.get(l.zone) ?? l.zone} · ${l.saison}`)
    info.append('div').text(`Couverture : ${formatCouverture(l[indicateur])}`)
    const pic = info.append('div')
    pic.append('span').text('Pic de grippe : ')
    pic.append('strong').text(formatEntier(l.grippeTaux100kPic))
    pic.append('span').text(' cas pour 100 000 hab.')
    info.style('display', null)
    const [cx, cy] = d3.pointer(evenement, conteneur)
    const noeud = info.node() as HTMLDivElement
    const gauche = cx + 16 + noeud.offsetWidth > conteneur.clientWidth ? cx - 16 - noeud.offsetWidth : cx + 16
    info.style('left', `${gauche}px`).style('top', `${Math.max(0, cy - noeud.offsetHeight - 8)}px`)
  }

  const desabonner = lien.abonner((code) => {
    points.attr('fill', (l) => (l.zone === code ? COULEUR_SURVOL : COULEUR_SAISON))
    points.filter((l) => l.zone === code).raise()
    const choisi = saisonChoisie.find((l) => l.zone === code)
    if (!choisi) {
      etiquette.text('')
      return
    }
    const px = x(choisi[indicateur])
    const aDroite = px < largeurUtile - 140
    etiquette
      .attr('x', aDroite ? px + 10 : px - 10)
      .attr('y', y(choisi.grippeTaux100kPic))
      .attr('dy', '0.35em')
      .attr('text-anchor', aDroite ? 'start' : 'end')
      .text(nomsRegions.get(code ?? '') ?? code ?? '')
  })

  return () => {
    desabonner()
    svg.remove()
    info.remove()
  }
}
