/** Phrases « À retenir » des vues, calculées à partir des données (elles restent justes si les données changent). */
import * as d3 from 'd3'
import type { IndicateurSaison, Maladie, VaccinationRegion } from '../../api/types'
import type { FicheSaison } from '../../charts/comparateurSaisons'
import { ordinal } from '../../charts/comparateurSaisons'
import { pearson, texteCoefficient, type IndicateurCouverture } from '../../charts/nuageCroisement'
import { correlationFacteur, type HiverFacteurs, medianesVirus, type MesureForce, seuilHasard } from '../../charts/facteurs'
import { formatEntier } from '../../charts/format'
import { formatRegion, type LigneRegion, type MesureRegion } from '../../charts/regions'
import { comparerPeriodes, type TotalSaison } from '../../charts/totaux'
import type { SaisonVirusVaccin } from '../../charts/virusVaccin'

/** Calendrier : les 5 hivers les plus forts et le plus récent d'entre eux. */
export function resumeCalendrier(indicateurs: IndicateurSaison[], maladie: Maladie, zone: string): string | null {
  const completes = indicateurs.filter(
    (i) => i.maladie === maladie && i.zone === zone && i.complete && i.taux100kPic !== null,
  )
  if (completes.length < 10) return null
  const top = [...completes].sort((a, b) => d3.descending(a.taux100kPic as number, b.taux100kPic as number)).slice(0, 5)
  const plusRecent = d3.max(top, (i) => i.saison) as string
  const premier = top[0]
  return (
    `Les 5 hivers les plus forts sur ${completes.length} : ${top.map((i) => i.saison).join(', ')}. ` +
    `Le plus récent d'entre eux est ${plusRecent} ; le record, ${premier.saison}, a atteint ` +
    `${formatEntier(premier.taux100kPic as number)} cas pour 100 000 habitants en une semaine.`
  )
}

/** Comparateur : où se placent les deux saisons parmi tous les hivers (par tiers : forts, moyens, calmes). */
function placeSaison(fiche: FicheSaison): string | null {
  const { saison, classement, nbSaisonsCompletes: n, complete } = fiche
  if (classement === null || n < 4) return null
  if (!complete) return `${saison} n'est pas terminé (pic provisoire : ${ordinal(classement)} sur ${n + 1})`
  const position = classement / n
  const verdict = position <= 1 / 3 ? 'parmi les plus forts' : position > 2 / 3 ? 'parmi les plus calmes' : 'dans la moyenne'
  return `${saison} est ${ordinal(classement)} sur ${n}, ${verdict}`
}

export function resumeComparateur(fiches: FicheSaison[]): string | null {
  const places = fiches.map(placeSaison).filter((p): p is string => p !== null)
  if (places.length === 0) return null
  return `Du plus fort au plus faible : ${places.join(' ; ')}.`
}

/** Vaccination : corrélation sur toutes les saisons, puis à l'intérieur de chaque saison (écarts à la moyenne de la saison). */
export function correlationsVaccination(lignes: VaccinationRegion[], indicateur: IndicateurCouverture) {
  const valides = lignes.filter((l) => l[indicateur] !== null && l.grippeTaux100kPic !== null)
  const global = pearson(valides.map((l) => [l[indicateur] as number, l.grippeTaux100kPic as number]))
  const moyennes = d3.rollup(
    valides,
    (v) => [d3.mean(v, (l) => l[indicateur] as number) as number, d3.mean(v, (l) => l.grippeTaux100kPic as number) as number],
    (l) => l.saison,
  )
  const intra = pearson(
    valides.map((l) => {
      const [mx, my] = moyennes.get(l.saison) as number[]
      return [(l[indicateur] as number) - mx, (l.grippeTaux100kPic as number) - my]
    }),
  )
  return { global, intra }
}

export function resumeVaccination(lignes: VaccinationRegion[], indicateur: IndicateurCouverture): string | null {
  const { global, intra } = correlationsVaccination(lignes, indicateur)
  if (global === null || intra === null) return null
  const debut = `Toutes saisons confondues, ${texteCoefficient(global)}`
  if (Math.abs(intra) < Math.abs(global) / 2) {
    return (
      `${debut} : les régions plus vaccinées semblent avoir des hivers moins forts. Mais à l'intérieur d'un même ` +
      `hiver, ${texteCoefficient(intra)} : le lien vient surtout des différences d'un hiver à l'autre, pas d'une ` +
      `région à l'autre.`
    )
  }
  return `${debut}, et ${texteCoefficient(intra)} à l'intérieur d'un même hiver. Une corrélation ne prouve pas une cause.`
}

/** Virus et vaccin : les deux hivers les plus forts, leur virus majoritaire, et le vaccin le moins efficace. */
export function resumeVirusVaccin(saisons: SaisonVirusVaccin[]): string | null {
  const [premier, second] = [...saisons].sort((a, b) => d3.descending(a.pic ?? 0, b.pic ?? 0))
  const pire = d3.least(saisons.filter((s) => s.efficacite !== null), (s) => s.efficacite as number)
  if (!second || !pire) return null
  const majoritaire = (s: SaisonVirusVaccin) => {
    const noms = { partH1n1: 'H1N1', partH3n2: 'H3N2', partB: 'B' } as const
    return noms[d3.greatest(Object.keys(noms) as (keyof typeof noms)[], (c) => s.parts[c] ?? 0) ?? 'partB']
  }
  const virus = [majoritaire(premier), majoritaire(second)]
  const phrase =
    virus[0] === virus[1]
      ? `dominés par ${virus[0]}`
      : `dominés l'un par ${virus[0]}, l'autre par ${virus[1]}`
  return (
    `Les deux hivers les plus forts de la période, ${premier.saison} et ${second.saison}, sont ${phrase}. ` +
    `Le vaccin a été le moins efficace en ${pire.saison} (${pire.efficacite} %). Deux exemples ne font pas une règle : ` +
    `la synthèse ci-dessous compare tous les hivers.`
  )
}

/** Synthèse : dit si un facteur, pris seul, se distingue du hasard. */
export function resumeFacteurs(hivers: HiverFacteurs[], mesure: MesureForce): string | null {
  const noms = { efficacite: "l'efficacité du vaccin", couverture: 'la vaccination des 65 ans et plus', rangPic: 'le moment du pic' } as const
  const liens = (Object.keys(noms) as (keyof typeof noms)[]).map((f) => ({ nom: noms[f], ...correlationFacteur(hivers, f, mesure) }))
  if (liens.some((l) => l.r === null)) return null
  const nets = liens.filter((l) => Math.abs(l.r as number) >= seuilHasard(l.n))
  const [h1, h3] = medianesVirus(hivers, mesure)
  const virus =
    h1.mediane !== null && h3.mediane !== null
      ? ` Les hivers H3N2 ont une médiane de ${formatEntier(h3.mediane)}, contre ${formatEntier(h1.mediane)} pour H1N1, mais les deux groupes se chevauchent.`
      : ''
  if (nets.length === 0) {
    return `Aucun facteur, pris seul, n'explique la force d'un hiver : ni l'efficacité du vaccin, ni la vaccination, ni le moment du pic n'ont un lien plus net que le hasard.${virus}`
  }
  return `Un lien ressort : ${nets.map((l) => `${l.nom} (${texteCoefficient(l.r)})`).join(', ')}. Il ne prouve pas une cause.${virus}`
}

/** Avant et après le Covid. */
export function resumeCovid(totaux: TotalSaison[], maladie: Maladie): string | null {
  const c = comparerPeriodes(totaux)
  if (!c) return null
  const nom = { grippe: 'La grippe', gastro: 'La gastro-entérite', varicelle: 'La varicelle' }[maladie]
  const pct = Math.round(Math.abs(c.variation) * 100)
  const sens = c.variation < 0 ? 'de moins' : 'de plus'
  const base = `${nom} : ${pct} % ${sens} depuis 2021-22 qu'avant le Covid, en moyenne sur ${c.nbApres} saisons.`
  return c.toutesSousMinimum
    ? `${base} Chacune est sous la plus faible des saisons 2010-11 à 2018-19.`
    : `${base} Mais les saisons varient beaucoup : certaines restent dans les niveaux d'avant.`
}

/** Régions : la première de la liste, et le nombre d'hivers où l'écart va dans le même sens. */
export function resumeRegions(lignes: LigneRegion[], mesure: MesureRegion): string | null {
  const tete = lignes[0]
  const queue = lignes[lignes.length - 1]
  if (!tete || tete.hivers.length < 5) return null
  if (mesure === 'avance') {
    const n = tete.hivers.filter((h) => h.valeur < -0.05).length
    return `${tete.nom} est la région la plus en avance : plus tôt que la région médiane ${n} hivers sur ${tete.hivers.length}, de ${formatRegion(tete.mediane, mesure).replace(' plus tôt', '')} en général.`
  }
  const n = tete.hivers.filter((h) => h.valeur > 1).length
  return `${tete.nom} est la plus touchée : ${formatRegion(tete.mediane, mesure)} en général, et au-dessus d'elle ${n} hivers sur ${tete.hivers.length}. À l'autre bout, ${queue.nom} : ${Math.round(queue.mediane * 100)} %.`
}
