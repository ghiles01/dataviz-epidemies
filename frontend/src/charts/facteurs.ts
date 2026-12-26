/**
 * Synthèse (question centrale) : la force de chaque hiver face à quatre facteurs, un panneau par facteur.
 *
 * Les panneaux partagent la même échelle verticale (la force de l'hiver) : un point = un hiver.
 *   1. virus dominant (catégories, trait = médiane) ; 2. efficacité du vaccin ; 3. couverture des 65 ans et plus ;
 *   4. moment du pic.
 * Survoler un hiver l'allume dans les quatre panneaux. Points pleins : avant la rupture de mars 2020 ; points
 * creux : après. L'hiver 2020-21, presque sans grippe (Covid), est montré par une croix et exclu des calculs.
 */
import * as d3 from 'd3'
import type { IndicateurSaison, LigneSaison, SousTypeDominant } from '../api/types'
import { debutsDeMois } from './calendrier'
import { momentDuRang } from './comparateurSaisons'
import { formatEntier } from './format'
import { pearson, texteCoefficient } from './nuageCroisement'

export type MesureForce = 'pic' | 'cumul'
export const MESURES: Record<MesureForce, { nom: string; axe: string }> = {
  pic: { nom: 'Pic de la saison', axe: 'Pic (cas pour 100 000 hab. en une semaine)' },
  cumul: { nom: 'Total de la saison', axe: 'Total de la saison (cas pour 100 000 hab.)' },
}

export const SAISON_EXCLUE = '2020-21'
const PREMIERE_SAISON = '2008-09'
const COULEUR = '#184f95'
const COULEUR_SURVOL = '#eb6834'

export interface HiverFacteurs {
  saison: string
  pic: number
  cumul: number
  virus: SousTypeDominant | null
  efficacite: number | null
  couverture: number | null
  rangPic: number | null
  apresRupture: boolean
}
export type FacteurNumerique = 'efficacite' | 'couverture' | 'rangPic'

/** Une ligne par hiver complet depuis 2008-09 (début des données de virus et de vaccin). */
export function preparerFacteurs(lignes: LigneSaison[], indicateurs: IndicateurSaison[]): HiverFacteurs[] {
  const rangs = new Map(
    indicateurs.filter((i) => i.maladie === 'grippe' && i.zone === 'FR').map((i) => [i.saison, i.rangPic]),
  )
  return lignes
    .filter((l) => l.saison >= PREMIERE_SAISON && l.taux100kPic !== null && l.cumul100k !== null)
    .sort((a, b) => d3.ascending(a.saison, b.saison))
    .map((l) => ({
      saison: l.saison,
      pic: l.taux100kPic as number,
      cumul: l.cumul100k as number,
      virus: l.dominant,
      efficacite: l.efficacite,
      couverture: l.couv65plus,
      rangPic: rangs.get(l.saison) ?? null,
      apresRupture: l.apresRupture2020,
    }))
}

/** Corrélation d'un facteur avec la force de l'hiver, sans 2020-21. */
export function correlationFacteur(hivers: HiverFacteurs[], facteur: FacteurNumerique, mesure: MesureForce) {
  const couples = hivers
    .filter((h) => h.saison !== SAISON_EXCLUE && h[facteur] !== null)
    .map((h): [number, number] => [h[facteur] as number, h[mesure]])
  return { r: pearson(couples), n: couples.length }
}

/** Plus petit |r| qui se distingue du hasard au seuil de 5 % pour n points (test de Student, t approché). */
export function seuilHasard(n: number): number {
  const ddl = n - 2
  if (ddl < 1) return 1
  const t = 1.96 + 2.5 / ddl
  return t / Math.sqrt(ddl + t * t)
}

export function medianesVirus(hivers: HiverFacteurs[], mesure: MesureForce) {
  return (['H1N1', 'H3N2', 'B'] as const).map((virus) => {
    const groupe = hivers.filter((h) => h.virus === virus && h.saison !== SAISON_EXCLUE)
    return { virus, n: groupe.length, mediane: d3.median(groupe, (h) => h[mesure]) ?? null }
  })
}

interface Panneau {
  titre: string
  sousTitre: string
  position: (h: HiverFacteurs) => number | null
  axe: { x: number; texte: string }[]
  libelleAxe: string
}

const MARGE = { haut: 62, bas: 48, gauche: 48, droite: 14 }
const HAUTEUR_UTILE = 215

export function dessinerFacteurs(
  conteneur: HTMLElement,
  hivers: HiverFacteurs[],
  { mesure }: { mesure: MesureForce },
): () => void {
  const largeur = Math.max(conteneur.clientWidth, 300)
  const colonnes = largeur >= 1000 ? 4 : largeur >= 560 ? 2 : 1
  const rangees = Math.ceil(4 / colonnes)
  const largeurPanneau = largeur / colonnes
  const utile = largeurPanneau - MARGE.gauche - MARGE.droite
  const hauteurPanneau = HAUTEUR_UTILE + MARGE.haut + MARGE.bas
  const hauteur = rangees * hauteurPanneau

  const y = d3
    .scaleLinear()
    .domain([0, d3.max(hivers, (h) => h[mesure]) ?? 1])
    .nice()
    .range([HAUTEUR_UTILE, 0])

  function numerique(facteur: FacteurNumerique, titre: string, libelleAxe: string, format: (v: number) => string): Panneau {
    const valeurs = hivers.map((h) => h[facteur]).filter((v): v is number => v !== null)
    const [min, max] = d3.extent(valeurs) as [number, number]
    const marge = (max - min) * 0.06 || 1
    const x = d3.scaleLinear().domain([min - marge, max + marge]).range([0, utile])
    const { r, n } = correlationFacteur(hivers, facteur, mesure)
    const mois = debutsDeMois().filter((m) => m.rang >= min - marge && m.rang <= max + marge)
    return {
      titre,
      sousTitre: `${texteCoefficient(r)} sur ${n} hivers`,
      position: (h) => (h[facteur] === null ? null : x(h[facteur] as number)),
      axe:
        facteur === 'rangPic'
          ? mois.map((m) => ({ x: x(m.rang), texte: m.libelle }))
          : x.ticks(4).map((v) => ({ x: x(v), texte: format(v) })),
      libelleAxe,
    }
  }

  const virus = medianesVirus(hivers, mesure)
  const xVirus = d3.scalePoint<string>().domain(virus.map((v) => v.virus)).range([0, utile]).padding(0.5)
  // Léger décalage horizontal des hivers d'un même virus pour qu'ils ne se cachent pas.
  const decalage = new Map<string, number>()
  for (const v of virus) {
    hivers.filter((h) => h.virus === v.virus).forEach((h, i) => decalage.set(h.saison, ((i % 3) - 1) * 9))
  }
  const panneaux: Panneau[] = [
    {
      titre: 'Virus dominant',
      sousTitre: 'trait : médiane du groupe',
      position: (h) => (h.virus === null ? null : (xVirus(h.virus) ?? 0) + (decalage.get(h.saison) ?? 0)),
      axe: virus.map((v) => ({ x: xVirus(v.virus) ?? 0, texte: v.virus })),
      libelleAxe: virus.map((v) => `${v.n}`).join(' · ') + ' hivers',
    },
    numerique('efficacite', 'Efficacité du vaccin', 'Estimation CDC (États-Unis)', (v) => `${v} %`),
    numerique('couverture', 'Vaccination des 65 ans et +', 'Couverture nationale', (v) => `${v} %`),
    numerique('rangPic', 'Moment du pic', 'Mois du pic', String),
  ]

  const legende = d3.select(conteneur).append('div').attr('class', 'legende-html')
  for (const [classe, texte] of [
    ['point-plein', 'hiver avant mars 2020'],
    ['point-creux', 'hiver après mars 2020 (grippe estimée autrement)'],
    ['point-croix', '2020-21 (Covid), hors calcul'],
  ]) {
    const e = legende.append('span').attr('class', 'classe')
    e.append('span').attr('class', classe).text(classe === 'point-croix' ? '×' : '')
    e.append('span').text(texte)
  }

  const svg = d3
    .select(conteneur)
    .append('svg')
    .attr('class', 'facteurs')
    .attr('viewBox', `0 0 ${largeur} ${hauteur}`)
    .attr('role', 'img')
    .attr(
      'aria-label',
      `Force de ${hivers.length} hivers selon quatre facteurs. ` +
        virus.map((v) => `${v.virus} : médiane ${v.mediane === null ? 'inconnue' : formatEntier(v.mediane)}`).join(', ') +
        '. ' +
        panneaux.slice(1).map((p) => `${p.titre} : ${p.sousTitre}`).join(', ') +
        '.',
    )

  const groupes = svg
    .selectAll<SVGGElement, Panneau>('g.panneau')
    .data(panneaux)
    .join('g')
    .attr('class', 'panneau')
    .attr(
      'transform',
      (_, i) =>
        `translate(${(i % colonnes) * largeurPanneau + MARGE.gauche},${Math.floor(i / colonnes) * hauteurPanneau + MARGE.haut})`,
    )
  groupes.append('text').attr('class', 'texte-fort').attr('y', -38).attr('font-size', 14).text((p) => p.titre)
  groupes.append('text').attr('y', -20).text((p) => p.sousTitre)

  const graduations = y.ticks(4)
  groupes.each(function (p) {
    const g = d3.select(this)
    g.selectAll('line.grille')
      .data(graduations)
      .join('line')
      .attr('class', 'grille')
      .attr('x2', utile)
      .attr('y1', (v) => y(v))
      .attr('y2', (v) => y(v))
      .attr('stroke', (v) => (v === 0 ? 'var(--axe)' : 'var(--grille)'))
    g.selectAll('text.graduation')
      .data(graduations)
      .join('text')
      .attr('class', 'graduation')
      .attr('x', -8)
      .attr('y', (v) => y(v))
      .attr('dy', '0.35em')
      .attr('text-anchor', 'end')
      .text((v) => formatEntier(v))
    g.selectAll('text.axe')
      .data(p.axe)
      .join('text')
      .attr('class', 'axe')
      .attr('x', (a) => a.x)
      .attr('y', HAUTEUR_UTILE + 18)
      .attr('text-anchor', 'middle')
      .text((a) => a.texte)
    g.append('text')
      .attr('x', utile / 2)
      .attr('y', HAUTEUR_UTILE + 36)
      .attr('text-anchor', 'middle')
      .text(p.libelleAxe)
  })

  // Médiane de chaque virus
  groupes
    .filter((_, i) => i === 0)
    .selectAll('line.mediane')
    .data(virus.filter((v) => v.mediane !== null))
    .join('line')
    .attr('class', 'mediane')
    .attr('x1', (v) => (xVirus(v.virus) ?? 0) - 24)
    .attr('x2', (v) => (xVirus(v.virus) ?? 0) + 24)
    .attr('y1', (v) => y(v.mediane as number))
    .attr('y2', (v) => y(v.mediane as number))
    .attr('stroke', '#0b0b0b')
    .attr('stroke-width', 2)

  const points = groupes
    .append('g')
    .selectAll<SVGGElement, { h: HiverFacteurs; px: number }>('g')
    .data((p) => hivers.flatMap((h) => {
      const px = p.position(h)
      return px === null ? [] : [{ h, px }]
    }))
    .join('g')
    .attr('transform', ({ h, px }) => `translate(${px},${y(h[mesure])})`)
  points
    .filter(({ h }) => h.saison !== SAISON_EXCLUE)
    .append('circle')
    .attr('class', 'marque')
    .attr('r', 5.5)
    .attr('fill', ({ h }) => (h.apresRupture ? '#fff' : COULEUR))
    .attr('stroke', COULEUR)
    .attr('stroke-width', 2)
  points
    .filter(({ h }) => h.saison === SAISON_EXCLUE)
    .append('path')
    .attr('class', 'marque')
    .attr('d', 'M-4,-4L4,4M-4,4L4,-4')
    .attr('stroke', '#52514e')
    .attr('stroke-width', 2)
  // Cible plus large que le point
  points
    .append('circle')
    .attr('r', 12)
    .attr('fill', 'transparent')
    .on('mouseenter', (e: MouseEvent, { h }) => allumer(e, h))
    .on('mouseleave', eteindre)

  const etiquettes = groupes
    .append('text')
    .attr('class', 'texte-halo texte-fort')
    .attr('pointer-events', 'none')
    .attr('text-anchor', 'middle')

  const info = d3.select(conteneur).append('div').attr('class', 'info-bulle').attr('role', 'status').style('display', 'none')

  function allumer(evenement: MouseEvent, h: HiverFacteurs) {
    points.attr('opacity', (d) => (d.h === h ? 1 : 0.25))
    points.filter((d) => d.h === h).select('.marque').attr('stroke', COULEUR_SURVOL)
    points.filter((d) => d.h === h && !h.apresRupture).select('circle.marque').attr('fill', COULEUR_SURVOL)
    etiquettes
      .attr('x', (p) => Math.min(Math.max(p.position(h) ?? 0, 24), utile - 24))
      .attr('y', y(h[mesure]) - 13)
      .text((p) => (p.position(h) === null ? '' : h.saison))
    info.selectAll('*').remove()
    info.append('div').attr('class', 'titre').text(`Hiver ${h.saison}`)
    for (const texte of [
      `Pic : ${formatEntier(h.pic)} · total : ${formatEntier(h.cumul)} cas pour 100 000 hab.`,
      `Virus dominant : ${h.virus ?? 'trop peu de virus typés'}`,
      `Efficacité du vaccin : ${h.efficacite === null ? 'non estimée' : `${h.efficacite} %`}`,
      `Couverture 65 ans et plus : ${h.couverture === null ? 'non publiée' : `${String(h.couverture).replace('.', ',')} %`}`,
      ...(h.rangPic === null ? [] : [`Pic atteint ${momentDuRang(h.rangPic)}`]),
    ])
      info.append('div').text(texte)
    info.style('display', null)
    const [cx, cy] = d3.pointer(evenement, conteneur)
    const noeud = info.node() as HTMLDivElement
    const gauche = cx + 18 + noeud.offsetWidth > conteneur.clientWidth ? cx - 18 - noeud.offsetWidth : cx + 18
    info
      .style('left', `${Math.max(0, gauche)}px`)
      .style('top', `${Math.min(Math.max(0, cy + 14), conteneur.clientHeight - noeud.offsetHeight)}px`)
  }
  function eteindre() {
    points.attr('opacity', 1)
    points.select('circle.marque').attr('stroke', COULEUR).attr('fill', ({ h }) => (h.apresRupture ? '#fff' : COULEUR))
    points.select('path.marque').attr('stroke', '#52514e')
    etiquettes.text('')
    info.style('display', 'none')
  }

  return () => {
    legende.remove()
    svg.remove()
    info.remove()
  }
}
