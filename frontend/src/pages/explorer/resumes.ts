/** Phrases « À retenir » des vues, calculées à partir des données (elles restent justes si les données changent). */
import * as d3 from 'd3'
import type { IndicateurSaison, Maladie, VaccinationRegion } from '../../api/types'
import type { FicheSaison } from '../../charts/comparateurSaisons'
import { ordinal } from '../../charts/comparateurSaisons'
import { pearson, texteCoefficient, type IndicateurCouverture } from '../../charts/nuageCroisement'
import { formatEntier } from '../../charts/format'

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
