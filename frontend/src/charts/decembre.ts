/**
 * Peut-on prévoir l'hiver en décembre ? Niveau de grippe des semaines 48 à 50 (axe horizontal) et pic final.
 * Seulement les hivers dont le pic arrive après ces semaines : sinon, décembre contient déjà le pic.
 * Le trait vertical montre où en est la saison en cours, si ses trois semaines sont connues.
 */
import * as d3 from 'd3'
import type { IndicateurSaison, PointIncidence } from '../api/types'
import { formatEntier } from './format'
import { creerInfoBulle } from './infoBulle'

/** Rangs des semaines ISO 48 à 50. */
const RANGS = [13, 14, 15]
export interface HiverDecembre { saison: string; decembre: number; pic: number }

export function preparerDecembre(points: PointIncidence[], indicateurs: IndicateurSaison[]) {
  const niveaux = new Map<string, number>()
  for (const [saison, p] of d3.group(points, (q) => q.saison)) {
    const v = p.filter((q) => RANGS.includes(q.rang) && q.taux100k !== null).map((q) => q.taux100k as number)
    if (v.length === RANGS.length) niveaux.set(saison, d3.mean(v) as number)
  }
  const series = indicateurs.filter((i) => i.maladie === 'grippe' && i.zone === 'FR')
  const hivers = series
    .filter((i) => i.complete && (i.rangPic ?? 0) > 15 && niveaux.has(i.saison))
    .map((i): HiverDecembre => ({ saison: i.saison, decembre: niveaux.get(i.saison) as number, pic: i.taux100kPic as number }))
  const derniere = d3.max(points, (p) => p.saison) ?? ''
  const terminee = series.find((i) => i.saison === derniere)?.complete
  const enCours = !terminee && niveaux.has(derniere) ? { saison: derniere, decembre: niveaux.get(derniere) as number } : null
  return { hivers, enCours }
}

/** Corrélation de rangs (Spearman), peu sensible aux hivers extrêmes. */
export function spearman(couples: [number, number][]): number | null {
  if (couples.length < 3) return null
  const rangs = (v: number[]) => {
    const t = [...v].sort(d3.ascending)
    return v.map((a) => (t.indexOf(a) + t.lastIndexOf(a)) / 2)
  }
  const a = rangs(couples.map((c) => c[0]))
  const b = rangs(couples.map((c) => c[1]))
  const ma = d3.mean(a) as number
  const mb = d3.mean(b) as number
  return d3.sum(a, (v, i) => (v - ma) * (b[i] - mb)) / Math.sqrt(d3.sum(a, (v) => (v - ma) ** 2) * d3.sum(b, (v) => (v - mb) ** 2))
}

export function dessinerDecembre(conteneur: HTMLElement, { hivers, enCours }: ReturnType<typeof preparerDecembre>): () => void {
  const M = { haut: 28, droite: 16, bas: 46, gauche: 56 }
  const largeur = Math.max(conteneur.clientWidth, 320)
  const hauteur = 380
  const l = largeur - M.gauche - M.droite
  const h = hauteur - M.haut - M.bas
  const x = d3.scaleLinear().domain([0, Math.max(d3.max(hivers, (d) => d.decembre) ?? 1, enCours?.decembre ?? 0)]).nice().range([0, l])
  const y = d3.scaleLinear().domain([0, d3.max(hivers, (d) => d.pic) ?? 1]).nice().range([h, 0])
  const rho = spearman(hivers.map((d) => [d.decembre, d.pic]))
  const texteRho = `corrélation de rangs : ${(rho ?? 0).toFixed(2).replace('.', ',').replace('-', '−')} (${hivers.length} hivers)`
  const svg = d3.select(conteneur).append('svg').attr('viewBox', `0 0 ${largeur} ${hauteur}`).attr('role', 'img')
    .attr('aria-label', `Niveau de grippe début décembre et pic final de ${hivers.length} hivers, ${texteRho}.`)
  svg.append('text').attr('class', 'texte-fort').attr('x', largeur - M.droite).attr('y', 14).attr('text-anchor', 'end').text(texteRho)
  svg.append('text').attr('x', 4).attr('y', 14).text('Pic final')
  const zone = svg.append('g').attr('transform', `translate(${M.gauche},${M.haut})`)
  for (const v of y.ticks(5)) {
    zone.append('line').attr('x2', l).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', v === 0 ? 'var(--axe)' : 'var(--grille)')
    zone.append('text').attr('x', -8).attr('y', y(v)).attr('dy', '0.35em').attr('text-anchor', 'end').text(formatEntier(v))
  }
  for (const v of x.ticks(6)) zone.append('text').attr('x', x(v)).attr('y', h + 18).attr('text-anchor', 'middle').text(formatEntier(v))
  zone.append('text').attr('x', l / 2).attr('y', h + 38).attr('text-anchor', 'middle').text('Niveau moyen des semaines 48 à 50 (cas pour 100 000 hab.)')
  if (enCours) {
    const px = x(enCours.decembre)
    zone.append('line').attr('x1', px).attr('x2', px).attr('y2', h).attr('stroke', '#eb6834').attr('stroke-width', 2).attr('stroke-dasharray', '5 4')
    const droite = px < l - 130
    zone.append('text').attr('class', 'texte-halo texte-fort').attr('x', droite ? px + 6 : px - 6).attr('y', 10).attr('text-anchor', droite ? 'start' : 'end').text(`${enCours.saison}, en cours`)
  }
  const info = creerInfoBulle(conteneur)
  zone.append('g').selectAll('circle').data(hivers).join('circle')
    .attr('cx', (d) => x(d.decembre)).attr('cy', (d) => y(d.pic)).attr('r', 6).attr('fill', '#2a78d6').attr('fill-opacity', 0.75).attr('stroke', '#fff')
    .on('mousemove', (e: MouseEvent, d) => info.montrer(e, `Hiver ${d.saison}`, [`Début décembre : ${formatEntier(d.decembre)}`, `Pic final : ${formatEntier(d.pic)} cas pour 100 000 hab.`]))
    .on('mouseleave', info.cacher)
  return () => {
    svg.remove()
    info.retirer()
  }
}
