/**
 * Virus et vaccin (maquette 4, tâche T3) : trois graphiques empilés, alignés sur les mêmes saisons, chacun
 * avec sa propre échelle (jamais deux axes Y sur un même graphique) :
 *   1. intensité : pic de grippe (barres) ;
 *   2. virus détectés (FluNet) : part de H1N1, H3N2 et B (barres empilées à 100 %), ▲ = nouvelle souche H3N2
 *      dans le vaccin ;
 *   3. efficacité du vaccin avec son intervalle de confiance à 95 % (point + trait).
 * Survol d'une saison : la colonne s'éclaire dans les trois graphiques, info-bulle commune.
 * Légende cliquable : isoler un sous-type.
 */
import * as d3 from 'd3'
import type { LigneSaison, VirusSaison } from '../api/types'
import { formatEntier } from './format'

export const PREMIERE_SAISON_VIRUS = '2008-09'

/** Sous-types dans l'ordre de la charte (bas → haut des barres empilées). */
export const SOUS_TYPES = [
  { cle: 'partH1n1', nom: 'A(H1N1)', couleur: '#2a78d6' },
  { cle: 'partH3n2', nom: 'A(H3N2)', couleur: '#eb6834' },
  { cle: 'partB', nom: 'B', couleur: '#1baf7a' },
] as const
export type CleSousType = (typeof SOUS_TYPES)[number]['cle']

const COULEUR_PIC = '#52514e'
const COULEUR_SURVOL = '#f0efec'
/** En dessous de ce nombre de virus typés, les parts sont trop incertaines : on l'écrit sous la barre. */
const SEUIL_VIRUS = 100

export interface SaisonVirusVaccin {
  saison: string
  pic: number | null
  parts: Record<CleSousType, number | null>
  /** Nombre de virus détectés dans la saison (FluNet). */
  nbVirus: number | null
  soucheH3n2Changee: boolean | null
  efficacite: number | null
  efficaciteBas: number | null
  efficaciteHaut: number | null
}

/** Une ligne par saison depuis 2008-09, à partir de croisements-saisons.json et virus-saison.json. */
export function preparerVirusVaccin(lignes: LigneSaison[], virus: VirusSaison[]): SaisonVirusVaccin[] {
  const totalParSaison = new Map(virus.map((v) => [v.saison, v.total]))
  return lignes
    .filter((l) => l.saison >= PREMIERE_SAISON_VIRUS)
    .sort((a, b) => d3.ascending(a.saison, b.saison))
    .map((l) => ({
      saison: l.saison,
      pic: l.taux100kPic,
      parts: { partH1n1: l.partH1n1, partH3n2: l.partH3n2, partB: l.partB },
      nbVirus: totalParSaison.get(l.saison) ?? null,
      soucheH3n2Changee: l.soucheH3n2Changee,
      efficacite: l.efficacite,
      efficaciteBas: l.efficaciteBas,
      efficaciteHaut: l.efficaciteHaut,
    }))
}

/** Segments empilés d'une saison : [début, fin] de chaque sous-type, de 0 à 1. */
export function segmentsEmpiles(parts: Record<CleSousType, number | null>) {
  let debut = 0
  return SOUS_TYPES.map((t) => {
    const part = parts[t.cle] ?? 0
    const segment = { ...t, debut, fin: debut + part, part }
    debut += part
    return segment
  })
}

/** « 33 % » */
export function formatPart(part: number | null): string {
  return part === null ? '–' : `${Math.round(part * 100)} %`
}

const MARGE = { gauche: 48, droite: 12 }
const HAUTEUR_PIC = 170
const HAUTEUR_PARTS = 190
const HAUTEUR_TRIANGLES = 28
const HAUTEUR_EFFICACITE = 150
const ESPACE_TITRE = 34

export function dessinerVirusVaccin(conteneur: HTMLElement, saisons: SaisonVirusVaccin[]): () => void {
  const largeur = Math.max(conteneur.clientWidth, 640)
  const largeurUtile = largeur - MARGE.gauche - MARGE.droite
  const x = d3
    .scaleBand<string>()
    .domain(saisons.map((s) => s.saison))
    .range([0, largeurUtile])
    .paddingInner(0.18)
    .paddingOuter(0.05)
  const pas = x.step()
  const libelleCourt = x.bandwidth() < 52
  // Cadre étroit (article, tableau de bord) : une saison sur deux sous l'axe, sinon les libellés se chevauchent.
  const unLibelleSurDeux = pas < 40

  // Position verticale de chaque panneau
  const yPic0 = ESPACE_TITRE
  const yParts0 = yPic0 + HAUTEUR_PIC + ESPACE_TITRE + 22
  const yTriangles0 = yParts0 + HAUTEUR_PARTS + 18
  const yEff0 = yTriangles0 + HAUTEUR_TRIANGLES + ESPACE_TITRE + 8
  const hauteur = yEff0 + HAUTEUR_EFFICACITE + 30

  const svg = d3
    .select(conteneur)
    .append('svg')
    .attr('class', 'virus-vaccin')
    // Le dessin s'adapte à la largeur du cadre (viewBox + largeur 100 % en CSS) : jamais de débordement.
    .attr('viewBox', `0 0 ${largeur} ${hauteur}`)
    // « group » et non « img » : la légende contient des boutons accessibles au clavier.
    .attr('role', 'group')
    .attr(
      'aria-label',
      `Trois graphiques alignés sur les saisons ${saisons[0]?.saison} à ${saisons[saisons.length - 1]?.saison} : ` +
        'pic de grippe, part de chaque sous-type de virus, efficacité du vaccin.',
    )
  const zone = svg.append('g').attr('transform', `translate(${MARGE.gauche},0)`)

  // Colonne éclairée au survol (sous tout le reste)
  const colonne = zone
    .append('rect')
    .attr('y', yPic0 - 8)
    .attr('height', hauteur - yPic0 - 22)
    .attr('width', pas)
    .attr('rx', 6)
    .attr('fill', COULEUR_SURVOL)
    .style('display', 'none')

  function titre(y: number, texte: string) {
    zone.append('text').attr('class', 'texte-fort').attr('x', 0).attr('y', y - 14).text(texte)
  }
  function grille(y0: number, echelle: d3.ScaleLinear<number, number>, graduations: number[], format: (v: number) => string) {
    const g = zone.append('g').attr('transform', `translate(0,${y0})`)
    g.selectAll('line')
      .data(graduations)
      .join('line')
      .attr('x2', largeurUtile)
      .attr('y1', (v) => echelle(v))
      .attr('y2', (v) => echelle(v))
      .attr('stroke', (v) => (v === 0 ? 'var(--axe)' : 'var(--grille)'))
    g.selectAll('text')
      .data(graduations)
      .join('text')
      .attr('x', -8)
      .attr('y', (v) => echelle(v))
      .attr('dy', '0.35em')
      .attr('text-anchor', 'end')
      .text(format)
    return g
  }

  // --- 1. Pic de grippe ---
  titre(yPic0, 'Intensité : pic de grippe (cas pour 100 000 hab.)')
  const yPic = d3
    .scaleLinear()
    .domain([0, d3.max(saisons, (s) => s.pic ?? 0) || 1])
    .nice()
    .range([HAUTEUR_PIC, 0])
  grille(yPic0, yPic, yPic.ticks(4), (v) => formatEntier(v))
  zone
    .append('g')
    .attr('transform', `translate(0,${yPic0})`)
    .selectAll('rect')
    .data(saisons.filter((s) => s.pic !== null))
    .join('rect')
    .attr('x', (s) => x(s.saison) ?? 0)
    .attr('width', x.bandwidth())
    .attr('y', (s) => yPic(s.pic as number))
    .attr('height', (s) => HAUTEUR_PIC - yPic(s.pic as number))
    .attr('rx', 3)
    .attr('fill', COULEUR_PIC)

  // Rupture de mars 2020 : entre 2019-20 et 2020-21
  const xAvant = x('2019-20')
  if (xAvant !== undefined) {
    const xr = xAvant + x.bandwidth() + (pas - x.bandwidth()) / 2
    const rupture = zone.append('g').attr('transform', `translate(0,${yPic0})`)
    rupture
      .append('line')
      .attr('x1', xr)
      .attr('x2', xr)
      .attr('y1', -4)
      .attr('y2', HAUTEUR_PIC)
      .attr('stroke', '#0b0b0b')
      .attr('stroke-dasharray', '4 3')
    const note = rupture
      .append('text')
      .attr('class', 'texte-halo')
      .attr('x', xr + 6)
      .attr('y', 8)
      .text('mars 2020 : grippe estimée via l’indicateur IRA')
    // Pas assez de place à droite du trait : la note passe à gauche.
    const longueurNote = note.node()?.getComputedTextLength() ?? 0
    if (xr + 6 + longueurNote > largeurUtile) note.attr('x', xr - 6).attr('text-anchor', 'end')
  }

  // --- 2. Parts des sous-types ---
  titre(yParts0, 'Virus détectés (FluNet) : part de chaque sous-type')
  const yParts = d3.scaleLinear().domain([0, 1]).range([HAUTEUR_PARTS, 0])
  grille(yParts0, yParts, [0, 0.5, 1], (v) => `${v * 100} %`)
  let isole: CleSousType | null = null
  const segments = zone
    .append('g')
    .attr('transform', `translate(0,${yParts0})`)
    .selectAll('g')
    .data(saisons)
    .join('g')
    .attr('transform', (s) => `translate(${x(s.saison)},0)`)
    .selectAll('rect')
    .data((s) => segmentsEmpiles(s.parts).filter((seg) => seg.part > 0))
    .join('rect')
    .attr('width', x.bandwidth())
    // 2 px d'espace entre segments empilés
    .attr('y', (seg) => yParts(seg.fin) + (seg.fin < 0.999 ? 1 : 0))
    .attr('height', (seg) => Math.max(0, yParts(seg.debut) - yParts(seg.fin) - (seg.fin < 0.999 ? 1 : 0) - (seg.debut > 0 ? 1 : 0)))
    .attr('rx', 2)
    .attr('fill', (seg) => seg.couleur)
  // Peu de virus typés : effectif sous la barre
  zone
    .append('g')
    .attr('transform', `translate(0,${yParts0 + HAUTEUR_PARTS + 13})`)
    .selectAll('text')
    .data(saisons.filter((s) => s.nbVirus !== null && s.nbVirus < SEUIL_VIRUS))
    .join('text')
    .attr('x', (s) => (x(s.saison) ?? 0) + x.bandwidth() / 2)
    .attr('text-anchor', 'middle')
    .text((s) => `n=${s.nbVirus}`)

  // Légende cliquable (en haut à droite du panneau)
  const legende = zone.append('g').attr('class', 'legende-cliquable').attr('transform', `translate(${largeurUtile},${yParts0 - 18})`)
  let decalage = 0
  const entrees = [...SOUS_TYPES].reverse().map((t) => {
    const g = legende.append('g').style('cursor', 'pointer').attr('role', 'button').attr('tabindex', 0)
    const texte = g.append('text').attr('dy', '0.35em').attr('text-anchor', 'end').text(t.nom)
    const l = texte.node()?.getComputedTextLength() || 50
    texte.attr('x', -decalage)
    g.append('rect')
      .attr('x', -decalage - l - 18)
      .attr('y', -6)
      .attr('width', 12)
      .attr('height', 12)
      .attr('rx', 2)
      .attr('fill', t.couleur)
    g.attr('aria-label', `Isoler ${t.nom}`)
    decalage += l + 18 + 20
    g.on('click', () => basculer(t.cle)).on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        basculer(t.cle)
      }
    })
    return { cle: t.cle, g }
  })
  function basculer(cle: CleSousType) {
    isole = isole === cle ? null : cle
    segments.attr('opacity', (seg) => (isole === null || seg.cle === isole ? 1 : 0.15))
    for (const e of entrees) e.g.attr('opacity', isole === null || e.cle === isole ? 1 : 0.4)
  }

  // --- ▲ nouvelle souche H3N2 ---
  const triangles = zone.append('g').attr('transform', `translate(0,${yTriangles0})`)
  triangles.append('path').attr('d', d3.symbol(d3.symbolTriangle, 50)()).attr('transform', 'translate(5,4)').attr('fill', '#0b0b0b')
  triangles.append('text').attr('x', 14).attr('y', 4).attr('dy', '0.35em').text('nouvelle souche H3N2 dans le vaccin')
  triangles
    .selectAll('path.changement')
    .data(saisons.filter((s) => s.soucheH3n2Changee))
    .join('path')
    .attr('class', 'changement')
    .attr('d', d3.symbol(d3.symbolTriangle, 70)())
    .attr('transform', (s) => `translate(${(x(s.saison) ?? 0) + x.bandwidth() / 2},${HAUTEUR_TRIANGLES - 4})`)
    .attr('fill', '#0b0b0b')

  // --- 3. Efficacité du vaccin ---
  titre(yEff0, 'Efficacité du vaccin (%), intervalle de confiance à 95 %')
  const bornes = saisons.flatMap((s) => [s.efficaciteBas, s.efficaciteHaut, s.efficacite]).filter((v): v is number => v !== null)
  const yEff = d3
    .scaleLinear()
    .domain([Math.min(0, d3.min(bornes) ?? 0), Math.max(80, d3.max(bornes) ?? 80)])
    .nice()
    .range([HAUTEUR_EFFICACITE, 0])
  grille(yEff0, yEff, yEff.ticks(5), (v) => formatEntier(v).replace('-', '−'))
  const efficacite = zone.append('g').attr('transform', `translate(0,${yEff0})`)
  const avecValeur = saisons.filter((s) => s.efficacite !== null)
  efficacite
    .selectAll('line')
    .data(avecValeur.filter((s) => s.efficaciteBas !== null && s.efficaciteHaut !== null))
    .join('line')
    .attr('x1', (s) => (x(s.saison) ?? 0) + x.bandwidth() / 2)
    .attr('x2', (s) => (x(s.saison) ?? 0) + x.bandwidth() / 2)
    .attr('y1', (s) => yEff(s.efficaciteBas as number))
    .attr('y2', (s) => yEff(s.efficaciteHaut as number))
    .attr('stroke', '#0b0b0b')
    .attr('stroke-width', 2)
  efficacite
    .selectAll('circle')
    .data(avecValeur)
    .join('circle')
    .attr('cx', (s) => (x(s.saison) ?? 0) + x.bandwidth() / 2)
    .attr('cy', (s) => yEff(s.efficacite as number))
    .attr('r', 4.5)
    .attr('fill', '#0b0b0b')
  efficacite
    .selectAll('text.ne')
    .data(saisons.filter((s) => s.efficacite === null))
    .join('text')
    .attr('class', 'ne')
    .attr('x', (s) => (x(s.saison) ?? 0) + x.bandwidth() / 2)
    .attr('y', yEff(40))
    .attr('text-anchor', 'middle')
    .text('n.e.')

  // Axe des saisons (en bas)
  zone
    .append('g')
    .attr('transform', `translate(0,${yEff0 + HAUTEUR_EFFICACITE + 20})`)
    .selectAll('text')
    .data(saisons.filter((_, i) => !unLibelleSurDeux || i % 2 === 0))
    .join('text')
    .attr('x', (s) => (x(s.saison) ?? 0) + x.bandwidth() / 2)
    .attr('text-anchor', 'middle')
    .text((s) => (libelleCourt ? s.saison.slice(2) : s.saison))

  // --- Survol commun aux trois panneaux ---
  const info = d3.select(conteneur).append('div').attr('class', 'info-bulle').attr('role', 'status').style('display', 'none')
  zone
    .append('g')
    .selectAll('rect')
    .data(saisons)
    .join('rect')
    .attr('x', (s) => (x(s.saison) ?? 0) - (pas - x.bandwidth()) / 2)
    .attr('y', yPic0 - 8)
    .attr('width', pas)
    .attr('height', hauteur - yPic0 - 22)
    .attr('fill', 'transparent')
    .on('mouseenter', (evenement: MouseEvent, s) => {
      colonne.attr('x', (x(s.saison) ?? 0) - (pas - x.bandwidth()) / 2).style('display', null)
      afficherInfo(evenement, s)
    })
    .on('mousemove', (evenement: MouseEvent, s) => afficherInfo(evenement, s))
    .on('mouseleave', () => {
      colonne.style('display', 'none')
      info.style('display', 'none')
    })

  // La légende reste cliquable au-dessus des zones de survol
  legende.raise()

  function afficherInfo(evenement: MouseEvent, s: SaisonVirusVaccin) {
    info.selectAll('*').remove()
    info.append('div').attr('class', 'titre').text(`Hiver ${s.saison}`)
    const pic = info.append('div')
    pic.append('span').text('Pic : ')
    pic.append('strong').text(s.pic === null ? '–' : formatEntier(s.pic))
    pic.append('span').text(' cas pour 100 000 hab.')
    const parts = info.append('div').attr('class', 'ligne-info')
    for (const t of SOUS_TYPES) {
      parts.append('span').attr('class', 'carre').style('background', t.couleur)
      parts.append('span').text(`${t.nom.replace(/[A()]/g, '') || t.nom} ${formatPart(s.parts[t.cle])}`)
    }
    if (s.nbVirus !== null && s.nbVirus < SEUIL_VIRUS) {
      info.append('div').attr('class', 'secondaire').text(`Seulement ${s.nbVirus} virus typés : parts peu fiables`)
    }
    const eff = info.append('div')
    if (s.efficacite === null) {
      eff.text('Efficacité du vaccin : non estimée')
    } else {
      eff.append('span').text('Efficacité du vaccin : ')
      eff.append('strong').text(`${s.efficacite} %`)
      if (s.efficaciteBas !== null && s.efficaciteHaut !== null) {
        eff.append('span').text(` [${String(s.efficaciteBas).replace('-', '−')} ; ${s.efficaciteHaut}]`)
      }
    }
    if (s.soucheH3n2Changee) info.append('div').text('▲ nouvelle souche H3N2 dans le vaccin')
    info.append('div').attr('class', 'secondaire').text('Efficacité : estimation américaine (CDC)')
    info.style('display', null)
    const [cx, cy] = d3.pointer(evenement, conteneur)
    const noeud = info.node() as HTMLDivElement
    const gauche = cx + 16 + noeud.offsetWidth > conteneur.clientWidth ? cx - 16 - noeud.offsetWidth : cx + 16
    info.style('left', `${gauche}px`).style('top', `${Math.min(Math.max(0, cy - 40), conteneur.clientHeight - noeud.offsetHeight)}px`)
  }

  return () => {
    svg.remove()
    info.remove()
  }
}
