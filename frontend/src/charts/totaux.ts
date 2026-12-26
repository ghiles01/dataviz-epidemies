/**
 * Avant et après le Covid : le total de chaque saison, comparé à la période de référence 2010-11 → 2018-19
 * (bande = du plus faible au plus fort, trait = moyenne). Barres pleines : avant ; claires : après ; grises :
 * les deux saisons coupées par le Covid, exclues de la comparaison.
 */
import * as d3 from 'd3'
import type { IndicateurSaison, Maladie } from '../api/types'
import { formatEntier } from './format'
import { creerInfoBulle } from './infoBulle'

export const REF_DEBUT = '2010-11'
export const REF_FIN = '2018-19'
const SAISONS_COVID = ['2019-20', '2020-21']
const AVANT = '#184f95'
const APRES = '#eb6834'

export type Periode = 'avant' | 'covid' | 'apres'
export interface TotalSaison {
  saison: string
  total: number
  pic: number
  periode: Periode
}

export function preparerTotaux(indicateurs: IndicateurSaison[], maladie: Maladie, zone: string): TotalSaison[] {
  return indicateurs
    .filter((i) => i.maladie === maladie && i.zone === zone && i.complete && i.cumul100k !== null)
    .sort((a, b) => d3.ascending(a.saison, b.saison))
    .map((i) => ({
      saison: i.saison,
      total: i.cumul100k as number,
      pic: i.taux100kPic as number,
      periode: SAISONS_COVID.includes(i.saison) ? 'covid' : i.saison > '2020-21' ? 'apres' : 'avant',
    }))
}

/** Moyenne et étendue de la référence, moyenne d'après, et variation (−0,44 = −44 %). */
export function comparerPeriodes(totaux: TotalSaison[]) {
  const ref = totaux.filter((t) => t.saison >= REF_DEBUT && t.saison <= REF_FIN).map((t) => t.total)
  const apres = totaux.filter((t) => t.periode === 'apres').map((t) => t.total)
  if (ref.length < 5 || apres.length < 2) return null
  const moyenneRef = d3.mean(ref) as number
  const moyenneApres = d3.mean(apres) as number
  return {
    moyenneRef,
    min: d3.min(ref) as number,
    max: d3.max(ref) as number,
    moyenneApres,
    variation: moyenneApres / moyenneRef - 1,
    toutesSousMinimum: apres.every((v) => v < (d3.min(ref) as number)),
    nbApres: apres.length,
  }
}

const MARGE = { haut: 16, droite: 12, bas: 30, gauche: 52 }

export function dessinerTotaux(conteneur: HTMLElement, totaux: TotalSaison[]): () => void {
  const largeur = Math.max(conteneur.clientWidth, 320)
  const hauteur = 330
  const utile = largeur - MARGE.gauche - MARGE.droite
  const hUtile = hauteur - MARGE.haut - MARGE.bas
  const c = comparerPeriodes(totaux)
  const x = d3.scaleBand<string>().domain(totaux.map((t) => t.saison)).range([0, utile]).padding(0.2)
  const y = d3.scaleLinear().domain([0, d3.max(totaux, (t) => t.total) ?? 1]).nice().range([hUtile, 0])
  const couleur = { avant: AVANT, covid: '#c9c8c2', apres: APRES }

  const legende = d3.select(conteneur).append('div').attr('class', 'legende-html')
  for (const [fond, texte] of [
    [AVANT, 'avant le Covid'],
    ['#c9c8c2', 'saisons coupées par le Covid'],
    [APRES, 'après'],
    ['#d9e6f7', `étendue ${REF_DEBUT} à ${REF_FIN} (trait : moyenne)`],
  ]) {
    const e = legende.append('span').attr('class', 'classe')
    e.append('span').attr('class', 'pave').style('background', fond)
    e.append('span').text(texte)
  }
  const svg = d3
    .select(conteneur)
    .append('svg')
    .attr('viewBox', `0 0 ${largeur} ${hauteur}`)
    .attr('role', 'img')
    .attr(
      'aria-label',
      `Total de chaque saison, de ${totaux[0]?.saison} à ${totaux[totaux.length - 1]?.saison}.` +
        (c ? ` Moyenne ${formatEntier(c.moyenneRef)} avant le Covid, ${formatEntier(c.moyenneApres)} après.` : ''),
    )
  const zone = svg.append('g').attr('transform', `translate(${MARGE.gauche},${MARGE.haut})`)
  if (c)
    zone.append('rect').attr('width', utile).attr('y', y(c.max)).attr('height', y(c.min) - y(c.max)).attr('fill', '#d9e6f7')
  const grille = zone.append('g')
  for (const v of y.ticks(5)) {
    grille.append('line').attr('x2', utile).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', v === 0 ? 'var(--axe)' : 'var(--grille)')
    grille.append('text').attr('x', -8).attr('y', y(v)).attr('dy', '0.35em').attr('text-anchor', 'end').text(formatEntier(v))
  }
  const info = creerInfoBulle(conteneur)
  zone
    .append('g')
    .selectAll('rect')
    .data(totaux)
    .join('rect')
    .attr('x', (t) => x(t.saison) ?? 0)
    .attr('width', x.bandwidth())
    .attr('y', (t) => y(t.total))
    .attr('height', (t) => hUtile - y(t.total))
    .attr('rx', 2)
    .attr('fill', (t) => couleur[t.periode])
    .on('mousemove', (e: MouseEvent, t) =>
      info.montrer(e, `Saison ${t.saison}`, [
        `Total : ${formatEntier(t.total)} cas pour 100 000 hab.`,
        `Pic : ${formatEntier(t.pic)} en une semaine`,
        ...(c && t.periode === 'apres' ? [`${Math.round((t.total / c.moyenneRef - 1) * 100)} % par rapport à la moyenne de référence`.replace('-', '−')] : []),
      ]),
    )
    .on('mouseleave', info.cacher)
  if (c)
    zone.append('line').attr('x2', utile).attr('y1', y(c.moyenneRef)).attr('y2', y(c.moyenneRef)).attr('stroke', '#0b0b0b').attr('stroke-width', 1.5).attr('pointer-events', 'none')
  const pas = Math.ceil(56 / x.step())
  zone
    .append('g')
    .selectAll('text')
    .data(totaux.filter((_, i) => (totaux.length - 1 - i) % pas === 0))
    .join('text')
    .attr('x', (t) => (x(t.saison) ?? 0) + x.bandwidth() / 2)
    .attr('y', hUtile + 20)
    .attr('text-anchor', 'middle')
    .text((t) => t.saison)
  return () => {
    legende.remove()
    svg.remove()
    info.retirer()
  }
}
