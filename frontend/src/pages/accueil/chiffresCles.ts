/** Chiffres clés de la page d'accueil, calculés à partir de indicateurs-saison.json (grippe, France). */
import * as d3 from 'd3'
import type { IndicateurSaison } from '../../api/types'

export interface ChiffresCles {
  /** Nombre d'hivers complets classés. */
  nbHivers: number
  premiereSaison: string
  record: { saison: string; pic: number } | null
  /** Pic médian des hivers complets. */
  picMedian: number | null
  /** Saison en cours (incomplète, la plus récente) et son pic provisoire. */
  enCours: { saison: string; pic: number | null } | null
}

export function calculerChiffresCles(indicateurs: IndicateurSaison[]): ChiffresCles {
  const grippe = indicateurs
    .filter((i) => i.maladie === 'grippe' && i.zone === 'FR')
    .sort((a, b) => d3.ascending(a.saison, b.saison))
  const completes = grippe.filter((i) => i.complete && i.taux100kPic !== null)
  const meilleur = d3.greatest(completes, (i) => i.taux100kPic as number)
  const derniere = grippe[grippe.length - 1]
  return {
    nbHivers: completes.length,
    premiereSaison: grippe[0]?.saison ?? '',
    record: meilleur ? { saison: meilleur.saison, pic: meilleur.taux100kPic as number } : null,
    picMedian: completes.length ? (d3.median(completes, (i) => i.taux100kPic as number) ?? null) : null,
    enCours: derniere && !derniere.complete ? { saison: derniere.saison, pic: derniere.taux100kPic } : null,
  }
}
