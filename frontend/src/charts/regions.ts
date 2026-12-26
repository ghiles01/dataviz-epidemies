/**
 * Régions : un point par hiver et par région, trait = médiane de la région.
 * - avance : décalage de l'épidémie par rapport à la région médiane du même hiver, en jours (négatif = plus tôt).
 *   Le moment de l'épidémie est la date où la moitié des cas de la saison froide (rangs 8 à 38) est atteinte :
 *   plus stable que la semaine du pic, qui dépend d'une seule valeur.
 * - niveau : total de la saison rapporté à la région médiane du même hiver (1 = comme la médiane).
 * Hivers complets depuis 2007-08 (avant, trop de valeurs manquantes), sans 2020-21.
 */
import * as d3 from 'd3'
import type { Incidence, PointIncidence } from '../api/types'
import { formatEntier } from './format'
import { creerInfoBulle } from './infoBulle'

export type MesureRegion = 'avance' | 'niveau'
export const MESURES_REGIONS: Record<MesureRegion, string> = { avance: 'Qui est touché en premier', niveau: 'Qui est le plus touché' }
const PREMIERE = '2007-08'

/** Rang (fractionnaire) où la moitié des cas entre les rangs 8 et 38 est atteinte. */
export function momentEpidemie(points: PointIncidence[]): number | null {
  const p = points.filter((q) => q.rang >= 8 && q.rang <= 38).sort((a, b) => a.rang - b.rang)
  const total = d3.sum(p, (q) => q.taux100k ?? 0)
  if (!total) return null
  let cumul = 0
  for (let i = 0; i < p.length; i++) {
    const v = p[i].taux100k ?? 0
    if (cumul + v >= total / 2) return i === 0 ? p[i].rang : p[i - 1].rang + ((total / 2 - cumul) / v) * (p[i].rang - p[i - 1].rang)
    cumul += v
  }
  return null
}

export interface LigneRegion {
  zone: string
  nom: string
  mediane: number
  hivers: { saison: string; valeur: number }[]
}

export function preparerRegions(incidence: Incidence, noms: Map<string, string>, mesure: MesureRegion, saisonsCompletes: Set<string>): LigneRegion[] {
  const zones = Object.keys(incidence.zones).filter((z) => z !== 'FR')
  const brutes = new Map<string, Map<string, number>>()
  for (const z of zones) {
    for (const [saison, points] of d3.group(incidence.zones[z], (p) => p.saison)) {
      if (saison < PREMIERE || saison === '2020-21' || !saisonsCompletes.has(saison)) continue
      const v = mesure === 'avance' ? momentEpidemie(points) : d3.sum(points, (p) => p.taux100k ?? 0)
      if (v === null) continue
      if (!brutes.has(saison)) brutes.set(saison, new Map())
      brutes.get(saison)?.set(z, v)
    }
  }
  return zones
    .map((z) => {
      const hivers = [...brutes].flatMap(([saison, parZone]) => {
        const v = parZone.get(z)
        const m = d3.median(parZone.values())
        if (v === undefined || !m) return []
        return [{ saison, valeur: mesure === 'avance' ? (v - m) * 7 : v / m }]
      })
      return { zone: z, nom: noms.get(z) ?? z, hivers, mediane: d3.median(hivers, (h) => h.valeur) ?? 0 }
    })
    .sort((a, b) => (mesure === 'avance' ? a.mediane - b.mediane : b.mediane - a.mediane))
}

const decimal = (v: number, n: number) => v.toFixed(n).replace('.', ',').replace('-', '−')
export function formatRegion(v: number, mesure: MesureRegion): string {
  if (mesure === 'niveau') return `${Math.round(v * 100)} % de la région médiane`
  const j = Math.abs(v)
  return j < 0.05 ? 'comme la région médiane' : `${decimal(j, 1)} jour${j >= 2 ? 's' : ''} ${v < 0 ? 'plus tôt' : 'plus tard'}`
}

export function dessinerRegions(conteneur: HTMLElement, lignes: LigneRegion[], { mesure }: { mesure: MesureRegion }): () => void {
  const largeur = Math.max(conteneur.clientWidth, 320)
  const gauche = largeur < 560 ? 130 : 190
  const utile = largeur - gauche - 20
  const pas = 26
  const haut = 30
  const hUtile = lignes.length * pas
  const hauteur = haut + hUtile + 34
  const neutre = mesure === 'avance' ? 0 : 1
  const [min, max] = d3.extent(lignes.flatMap((l) => l.hivers.map((h) => h.valeur))) as [number, number]
  const x = d3.scaleLinear().domain([Math.min(min, neutre), Math.max(max, neutre)]).nice().range([0, utile])
  const y = (i: number) => i * pas + pas / 2

  const svg = d3
    .select(conteneur)
    .append('svg')
    .attr('viewBox', `0 0 ${largeur} ${hauteur}`)
    .attr('role', 'img')
    .attr('aria-label', `${MESURES_REGIONS[mesure]}, médiane par région : ${lignes.map((l) => `${l.nom} ${formatRegion(l.mediane, mesure)}`).join(', ')}.`)
  const zone = svg.append('g').attr('transform', `translate(${gauche},${haut})`)
  const [g, d] = mesure === 'avance' ? ['← plus tôt', 'plus tard →'] : ['← moins touchée', 'plus touchée →']
  zone.append('text').attr('x', x(neutre) - 10).attr('y', -12).attr('text-anchor', 'end').text(g)
  zone.append('text').attr('x', x(neutre) + 10).attr('y', -12).text(d)
  for (const v of x.ticks(largeur < 560 ? 4 : 7)) {
    zone.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y2', hUtile).attr('stroke', 'var(--grille)')
    zone.append('text').attr('x', x(v)).attr('y', hUtile + 20).attr('text-anchor', 'middle')
      .text(mesure === 'avance' ? `${formatEntier(v).replace('-', '−')} j` : `${Math.round(v * 100)} %`)
  }
  zone.append('line').attr('x1', x(neutre)).attr('x2', x(neutre)).attr('y2', hUtile).attr('stroke', '#0b0b0b')

  const info = creerInfoBulle(conteneur)
  const groupes = zone.selectAll('g.region').data(lignes).join('g').attr('class', 'region').attr('transform', (_, i) => `translate(0,${y(i)})`)
  groupes.append('text').attr('x', -10).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'texte-fort').text((l) => l.nom)
  const points = groupes
    .selectAll('circle')
    .data((l) => l.hivers.map((h) => ({ ...h, nom: l.nom })))
    .join('circle')
    .attr('cx', (h) => x(h.valeur))
    .attr('r', 4.5)
    .attr('fill', '#2a78d6')
    .attr('fill-opacity', 0.35)
    .on('mousemove', (e: MouseEvent, h) => {
      // Le même hiver s'allume dans toutes les régions.
      points.attr('fill', (p) => (p.saison === h.saison ? '#eb6834' : '#2a78d6')).attr('fill-opacity', (p) => (p.saison === h.saison ? 1 : 0.15))
      info.montrer(e, `${h.nom} · hiver ${h.saison}`, [formatRegion(h.valeur, mesure)])
    })
    .on('mouseleave', () => {
      points.attr('fill', '#2a78d6').attr('fill-opacity', 0.35)
      info.cacher()
    })
  groupes.append('line').attr('x1', (l) => x(l.mediane)).attr('x2', (l) => x(l.mediane)).attr('y1', -9).attr('y2', 9).attr('stroke', '#0d366b').attr('stroke-width', 3).attr('pointer-events', 'none')
  return () => {
    svg.remove()
    info.retirer()
  }
}
