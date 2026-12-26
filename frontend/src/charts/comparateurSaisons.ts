/**
 * Comparateur de saisons (maquette 2) : une courbe par saison, alignées sur le rang de la semaine
 * (0 = semaine 35, début septembre).
 *
 * - saisons A et B en couleur, autres saisons depuis 2010-11 en gris, médiane 2000-01 → 2019-20 en pointillés ;
 * - bande claire autour de A et B : intervalle de confiance à 95 % de l'estimation ;
 * - réticule vertical qui suit la souris, avec les valeurs des deux saisons dans l'info-bulle ;
 * - clic sur une courbe grise → `auChoixComparaison(saison)` (elle devient la saison B).
 */
import * as d3 from 'd3'
import type { IndicateurSaison, Maladie, PointIncidence } from '../api/types'
import { debutsDeMois, rangDansSaison, SEMAINE_RUPTURE_2020, saisonDeSemaine } from './calendrier'
import { formatEntier } from './format'

export const COULEUR_A = '#2a78d6'
export const COULEUR_B = '#eb6834'
export const COULEUR_AUTRES = '#c9c8c2'
export const COULEUR_MEDIANE = '#52514e'

/** Saisons en gris : depuis 2010-11 (assez pour situer, sans noyer les deux courbes choisies). */
export const PREMIERE_SAISON_GRISE = '2010-11'
/** Période de référence de la médiane : 20 hivers avant la rupture de 2020. */
export const MEDIANE_DEBUT = '2000-01'
export const MEDIANE_FIN = '2019-20'

/** Dernier rang possible (semaine 34, ou 53 les années à 53 semaines). */
const RANG_MAX = 52

/** Courbe d'une saison : une valeur par rang (null = semaine manquante ou pas encore passée). */
export type Courbe = (number | null)[]

/** Regroupe une série hebdomadaire en courbes indexées par rang. */
export function courbesParSaison(points: PointIncidence[]): Map<string, Courbe> {
  const courbes = new Map<string, Courbe>()
  for (const p of points) {
    let courbe = courbes.get(p.saison)
    if (!courbe) {
      courbe = Array.from({ length: RANG_MAX + 1 }, () => null)
      courbes.set(p.saison, courbe)
    }
    courbe[p.rang] = p.taux100k
  }
  return new Map([...courbes].sort(([a], [b]) => d3.ascending(a, b)))
}

/** Médiane, rang par rang, des saisons comprises entre `debut` et `fin` (valeurs manquantes ignorées). */
export function medianeParRang(courbes: Map<string, Courbe>, debut = MEDIANE_DEBUT, fin = MEDIANE_FIN): Courbe {
  const retenues = [...courbes].filter(([s]) => s >= debut && s <= fin).map(([, c]) => c)
  return d3.range(RANG_MAX + 1).map((rang) => {
    const valeurs = retenues.map((c) => c[rang]).filter((v): v is number => v !== null)
    // La semaine 53 n'existe que certaines années : pas de médiane sur trop peu de saisons.
    return valeurs.length >= Math.max(3, retenues.length / 2) ? (d3.median(valeurs) ?? null) : null
  })
}

export interface FicheSaison {
  saison: string
  /** Taux au pic (null si la saison n'a aucune valeur). */
  pic: number | null
  /** Rang de la semaine du pic (0 = semaine 35). */
  rangPic: number | null
  complete: boolean
  /** Place du pic parmi les saisons complètes, du plus fort au plus faible (pour une saison incomplète :
   *  la place qu'il aurait). */
  classement: number | null
  nbSaisonsCompletes: number
  /** Total de la saison et sa place (null si la saison n'est pas complète). */
  cumul: number | null
  classementCumul: number | null
}

/** Pic, semaine du pic et classement d'une saison, d'après indicateurs-saison.json. */
export function ficheSaison(
  indicateurs: IndicateurSaison[],
  maladie: Maladie,
  zone: string,
  saison: string,
): FicheSaison {
  const memeSerie = indicateurs.filter((i) => i.maladie === maladie && i.zone === zone)
  const ligne = memeSerie.find((i) => i.saison === saison)
  const pics = memeSerie
    .filter((i) => i.complete && i.taux100kPic !== null && i.saison !== saison)
    .map((i) => i.taux100kPic as number)
  const pic = ligne?.taux100kPic ?? null
  const cumul = ligne?.complete ? ligne.cumul100k : null
  return {
    saison,
    pic,
    rangPic: ligne?.rangPic ?? null,
    complete: ligne?.complete ?? false,
    classement: pic === null ? null : pics.filter((p) => p > pic).length + 1,
    nbSaisonsCompletes: pics.length + (ligne?.complete ? 1 : 0),
    cumul,
    classementCumul:
      cumul === null ? null : memeSerie.filter((i) => i.complete && (i.cumul100k ?? 0) > cumul).length + 1,
  }
}

/** « 1er », « 2e », « 37e ». */
export function ordinal(n: number): string {
  return n === 1 ? '1er' : `${n}e`
}

/** Moment de l'année d'un rang : « début janvier », « mi-février », « fin mars ». */
export function momentDuRang(rang: number): string {
  const mois = debutsDeMois()
  let i = mois.length - 1
  while (i > 0 && mois[i].rang > rang + 0.5) i--
  if (mois[0].rang > rang + 0.5) return 'fin août'
  const finMois = i + 1 < mois.length ? mois[i + 1].rang : mois[i].rang + 4.35
  const part = (rang + 0.5 - mois[i].rang) / (finMois - mois[i].rang)
  const nom = NOMS_MOIS[i]
  if (part < 1 / 3) return `début ${nom}`
  if (part < 2 / 3) return `mi-${nom}`
  return `fin ${nom}`
}

const NOMS_MOIS = ['septembre', 'octobre', 'novembre', 'décembre', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août']

export interface OptionsComparateur {
  maladie: Maladie
  saisonA: string
  saisonB: string
  /** Appelée au clic sur une courbe grise. */
  auChoixComparaison?: (saison: string) => void
}

const MARGE = { haut: 28, droite: 16, bas: 32, gauche: 48 }

/** Dessine le comparateur dans `conteneur` et renvoie la fonction de nettoyage. */
export function dessinerComparateur(
  conteneur: HTMLElement,
  points: PointIncidence[],
  options: OptionsComparateur,
): () => void {
  const { maladie, saisonA, saisonB, auChoixComparaison } = options
  const courbes = courbesParSaison(points)
  const mediane = medianeParRang(courbes)
  const vide: Courbe = []
  const courbeA = courbes.get(saisonA) ?? vide
  const courbeB = courbes.get(saisonB) ?? vide
  const grises = [...courbes].filter(([s]) => s >= PREMIERE_SAISON_GRISE && s !== saisonA && s !== saisonB)

  const largeur = Math.max(conteneur.clientWidth, 300)
  const margeHaut = MARGE.haut
  const hauteur = Math.round(Math.min(520, Math.max(340, largeur * 0.55)))
  const largeurUtile = largeur - MARGE.gauche - MARGE.droite
  const hauteurUtile = hauteur - margeHaut - MARGE.bas

  const pointsDe = (saison: string) => points.filter((p) => p.saison === saison).sort((a, b) => a.rang - b.rang)
  const toutes = [courbeA, courbeB, mediane, ...grises.map(([, c]) => c)]
  const maximum = Math.max(
    d3.max(toutes, (c) => d3.max(c, (v) => v ?? undefined)) ?? 1,
    d3.max([...pointsDe(saisonA), ...pointsDe(saisonB)], (p) => p.taux100kHaut ?? undefined) ?? 1,
  )
  const x = d3.scaleLinear().domain([0, RANG_MAX]).range([0, largeurUtile])
  const y = d3.scaleLinear().domain([0, maximum * 1.08]).nice().range([hauteurUtile, 0])

  const ligne = d3
    .line<number | null>()
    .defined((v) => v !== null)
    .x((_, i) => x(i))
    .y((v) => y(v as number))
    .curve(d3.curveMonotoneX)

  // --- Légende, en HTML au-dessus du graphique (elle passe à la ligne au lieu de déborder) ---
  const entrees = [
    { texte: saisonA, couleur: COULEUR_A, style: 'solid', epaisseur: 3 },
    { texte: saisonB, couleur: COULEUR_B, style: 'solid', epaisseur: 3 },
    { texte: `Médiane ${MEDIANE_DEBUT.slice(0, 4)}-${Number(MEDIANE_FIN.slice(0, 4)) + 1}`, couleur: COULEUR_MEDIANE, style: 'dashed', epaisseur: 2 },
    { texte: `Autres hivers depuis ${PREMIERE_SAISON_GRISE}`, couleur: COULEUR_AUTRES, style: 'solid', epaisseur: 2 },
  ]
  const legende = d3.select(conteneur).append('div').attr('class', 'legende-html')
  const elements = legende.selectAll('span.classe').data(entrees).join('span').attr('class', 'classe')
  elements
    .append('span')
    .attr('class', 'trait')
    .style('border-top', (e) => `${e.epaisseur}px ${e.style} ${e.couleur}`)
  elements.append('span').text((e) => e.texte)
  const legendeIc = legende.append('span').attr('class', 'classe')
  legendeIc.append('span').attr('class', 'pave').style('background', '#d9e6f7')
  legendeIc.append('span').text('Incertitude (IC 95 %)')

  const svg = d3
    .select(conteneur)
    .append('svg')
    .attr('class', 'comparateur')
    // Le dessin s'adapte à la largeur du cadre (viewBox + largeur 100 % en CSS) : jamais de débordement.
    .attr('viewBox', `0 0 ${largeur} ${hauteur}`)
    .attr('role', 'img')
    .attr(
      'aria-label',
      `Courbes de l'incidence semaine par semaine : saison ${saisonA} en bleu, ${saisonB} en orange, ` +
        `médiane ${MEDIANE_DEBUT} à ${MEDIANE_FIN} en pointillés, autres saisons depuis ${PREMIERE_SAISON_GRISE} en gris.`,
    )
  const zone = svg.append('g').attr('transform', `translate(${MARGE.gauche},${margeHaut})`)

  // --- Axes et grille ---
  const graduations = y.ticks(Math.max(3, Math.floor(hauteurUtile / 70)))
  const grille = zone.append('g').attr('class', 'grille')
  grille
    .selectAll('line')
    .data(graduations)
    .join('line')
    .attr('x2', largeurUtile)
    .attr('y1', (v) => y(v))
    .attr('y2', (v) => y(v))
    .attr('stroke', (v) => (v === 0 ? 'var(--axe)' : 'var(--grille)'))
  grille
    .selectAll('text')
    .data(graduations)
    .join('text')
    .attr('x', -8)
    .attr('y', (v) => y(v))
    .attr('dy', '0.35em')
    .attr('text-anchor', 'end')
    .text((v) => formatEntier(v))
  svg.append('text').attr('x', 4).attr('y', margeHaut - 14).text('Cas pour 100 000 hab.')

  const axeMois = zone.append('g').attr('transform', `translate(0,${hauteurUtile})`)
  const mois = axeMois
    .selectAll('g')
    .data(debutsDeMois())
    .join('g')
    .attr('transform', (m) => `translate(${x(m.rang)},0)`)
  mois.append('line').attr('y2', 5).attr('stroke', 'var(--axe)')
  mois
    .append('text')
    .attr('x', 4)
    .attr('y', 20)
    .text((m, i) => (largeurUtile < 480 && i % 2 ? '' : m.libelle))

  // --- Zone sensible à la souris (le réticule écoute tout le groupe, les courbes comprises) ---
  const interactif = zone.append('g')
  interactif.append('rect').attr('width', largeurUtile).attr('height', hauteurUtile).attr('fill', 'transparent')

  // --- Autres saisons, en gris, cliquables ---
  let saisonSurvolee: string | null = null
  const groupesGris = interactif
    .append('g')
    .selectAll<SVGGElement, [string, Courbe]>('g')
    .data(grises)
    .join('g')
    .attr('class', 'saison-grise')
    .style('cursor', auChoixComparaison ? 'pointer' : 'default')
  groupesGris
    .append('path')
    .attr('class', 'trait')
    .attr('d', ([, c]) => ligne(c))
    .attr('fill', 'none')
    .attr('stroke', COULEUR_AUTRES)
    .attr('stroke-width', 1.25)
  groupesGris
    .append('path')
    .attr('d', ([, c]) => ligne(c))
    .attr('fill', 'none')
    .attr('stroke', 'transparent')
    .attr('stroke-width', 9)
  groupesGris
    .on('mouseenter', function (_, [saison]) {
      d3.select(this).raise().select('.trait').attr('stroke', COULEUR_MEDIANE).attr('stroke-width', 2)
      saisonSurvolee = saison
    })
    .on('mouseleave', function () {
      d3.select(this).select('.trait').attr('stroke', COULEUR_AUTRES).attr('stroke-width', 1.25)
      saisonSurvolee = null
    })
    .on('click', (_, [saison]) => auChoixComparaison?.(saison))

  // --- Intervalles de confiance, médiane, saisons B puis A (A au-dessus) ---
  const courbesFixes = zone.append('g').attr('pointer-events', 'none')
  const bande = d3
    .area<PointIncidence>()
    .defined((p) => p.taux100kBas !== null && p.taux100kHaut !== null)
    .x((p) => x(p.rang))
    .y0((p) => y(p.taux100kBas as number))
    .y1((p) => y(p.taux100kHaut as number))
    .curve(d3.curveMonotoneX)
  for (const [saison, couleur] of [
    [saisonB, COULEUR_B],
    [saisonA, COULEUR_A],
  ]) {
    courbesFixes
      .append('path')
      .attr('class', 'bande-ic')
      .attr('d', bande(pointsDe(saison)))
      .attr('fill', couleur)
      .attr('fill-opacity', 0.16)
  }
  courbesFixes
    .append('path')
    .attr('d', ligne(mediane))
    .attr('fill', 'none')
    .attr('stroke', COULEUR_MEDIANE)
    .attr('stroke-width', 1.75)
    .attr('stroke-dasharray', '5 4')
  for (const [courbe, couleur] of [
    [courbeB, COULEUR_B],
    [courbeA, COULEUR_A],
  ] as const) {
    courbesFixes
      .append('path')
      .attr('d', ligne(courbe))
      .attr('fill', 'none')
      .attr('stroke', couleur)
      .attr('stroke-width', 2.5)
  }

  // --- Rupture de mars 2020, si une des deux saisons la traverse ---
  const saisonRupture = saisonDeSemaine(SEMAINE_RUPTURE_2020)
  if (maladie === 'grippe' && (saisonA === saisonRupture || saisonB === saisonRupture)) {
    const xr = x(rangDansSaison(SEMAINE_RUPTURE_2020))
    courbesFixes
      .append('line')
      .attr('x1', xr)
      .attr('x2', xr)
      .attr('y2', hauteurUtile)
      .attr('stroke', '#0b0b0b')
      .attr('stroke-dasharray', '4 3')
    courbesFixes
      .append('text')
      .attr('class', 'texte-halo')
      .attr('x', xr + 6)
      .attr('y', 12)
      .text(`mars 2020 : grippe estimée via l'indicateur IRA (${saisonRupture})`)
  }

  // --- Pics annotés ---
  const pics = [
    { saison: saisonB, courbe: courbeB, couleur: COULEUR_B },
    { saison: saisonA, courbe: courbeA, couleur: COULEUR_A },
  ]
    .map(({ saison, courbe, couleur }) => {
      const rang = d3.maxIndex(courbe, (v) => v ?? undefined)
      return rang >= 0 && courbe[rang] !== null ? { saison, rang, valeur: courbe[rang] as number, couleur } : null
    })
    .filter((p) => p !== null)
  const annotations = courbesFixes.append('g').selectAll('g').data(pics).join('g')
  annotations
    .append('circle')
    .attr('cx', (p) => x(p.rang))
    .attr('cy', (p) => y(p.valeur))
    .attr('r', 4)
    .attr('fill', (p) => p.couleur)
    .attr('stroke', '#fff')
    .attr('stroke-width', 1.5)
  annotations
    .append('text')
    .attr('class', 'texte-halo')
    .attr('x', (p) => Math.min(Math.max(x(p.rang), 60), largeurUtile - 60))
    .attr('y', (p) => y(p.valeur) - 10)
    .attr('text-anchor', 'middle')
    .attr('font-weight', 600)
    .text((p) => `${p.saison} · pic ${formatEntier(p.valeur)}`)

  // --- Réticule et info-bulle ---
  const reticule = zone.append('g').attr('pointer-events', 'none').style('display', 'none')
  reticule.append('line').attr('y2', hauteurUtile).attr('stroke', '#0b0b0b')
  const pastilleA = reticule.append('circle').attr('r', 4).attr('fill', COULEUR_A).attr('stroke', '#fff')
  const pastilleB = reticule.append('circle').attr('r', 4).attr('fill', COULEUR_B).attr('stroke', '#fff')
  const info = d3.select(conteneur).append('div').attr('class', 'info-bulle').attr('role', 'status').style('display', 'none')

  interactif
    .on('mousemove', (evenement: MouseEvent) => {
      const [px] = d3.pointer(evenement, zone.node())
      const rang = Math.max(0, Math.min(RANG_MAX, Math.round(x.invert(px))))
      reticule.style('display', null).attr('transform', `translate(${x(rang)},0)`)
      for (const [pastille, courbe] of [
        [pastilleA, courbeA],
        [pastilleB, courbeB],
      ] as const) {
        const v = courbe[rang]
        if (v === null || v === undefined) pastille.style('display', 'none')
        else pastille.style('display', null).attr('cy', y(v))
      }

      info.selectAll('*').remove()
      info.append('div').attr('class', 'titre').text(`Semaine ${rang + 1} de la saison (${momentDuRang(rang)})`)
      const lignes: [string, string | null, number | null | undefined][] = [
        [saisonA, COULEUR_A, courbeA[rang]],
        [saisonB, COULEUR_B, courbeB[rang]],
        ['Médiane', null, mediane[rang]],
      ]
      if (saisonSurvolee) lignes.push([`${saisonSurvolee} (clic : comparer)`, COULEUR_AUTRES, courbes.get(saisonSurvolee)?.[rang]])
      for (const [nom, couleur, valeur] of lignes) {
        const div = info.append('div').attr('class', 'ligne-info')
        div
          .append('span')
          .attr('class', couleur ? 'pastille' : 'pastille pointilles')
          .style('background', couleur ?? 'none')
        div.append('span').text(`${nom} : `)
        div.append('strong').text(valeur === null || valeur === undefined ? '–' : formatEntier(valeur))
      }
      info.style('display', null)
      const [cx, cy] = d3.pointer(evenement, conteneur)
      const noeud = info.node() as HTMLDivElement
      const l = noeud.offsetWidth
      const gauche = cx + 16 + l > conteneur.clientWidth ? cx - 16 - l : cx + 16
      info.style('left', `${gauche}px`).style('top', `${Math.min(cy + 12, conteneur.clientHeight - noeud.offsetHeight)}px`)
    })
    .on('mouseleave', () => {
      reticule.style('display', 'none')
      info.style('display', 'none')
    })

  return () => {
    legende.remove()
    svg.remove()
    info.remove()
  }
}
