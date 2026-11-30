import { describe, expect, it } from 'vitest'
import type { PointIncidence } from '../api/types'
import {
  debutsDeMois,
  libellesLegende,
  preparerCalendrier,
  rangDansSaison,
  saisonDeSemaine,
  SEUILS_CALENDRIER,
} from './calendrier'

function point(semaine: number, taux100k: number | null): PointIncidence {
  return { semaine, saison: saisonDeSemaine(semaine), rang: rangDansSaison(semaine), taux100k, taux100kBas: null, taux100kHaut: null }
}

describe('rangDansSaison', () => {
  it('vaut 0 pour la semaine 35 et suit le format des données', () => {
    expect(rangDansSaison(198435)).toBe(0)
    expect(rangDansSaison(198444)).toBe(9) // premier point de incidence-grippe.json
    expect(rangDansSaison(202647)).toBe(12)
  })
  it('passe correctement le changement d’année', () => {
    expect(rangDansSaison(202001)).toBe(18) // 2019 a 52 semaines
    expect(rangDansSaison(202012)).toBe(29)
    expect(rangDansSaison(202053)).toBe(18) // 2020 a 53 semaines
    expect(rangDansSaison(202101)).toBe(19)
  })
})

describe('saisonDeSemaine', () => {
  it('rattache les semaines 35 à 53 à la saison qui commence', () => {
    expect(saisonDeSemaine(199935)).toBe('1999-00')
    expect(saisonDeSemaine(200034)).toBe('1999-00')
    expect(saisonDeSemaine(202603)).toBe('2025-26')
  })
})

describe('preparerCalendrier', () => {
  it('regroupe par saison, trie et repère les pics en ignorant les valeurs manquantes', () => {
    const c = preparerCalendrier([point(198901, 300), point(198850, 1793), point(198750, null), point(198801, 40)])
    expect(c.saisons).toEqual(['1987-88', '1988-89'])
    expect(c.picParSaison.get('1988-89')).toBe(1793)
    expect(c.picParSaison.get('1987-88')).toBe(40)
    expect(c.picGlobal?.semaine).toBe(198850)
  })
  it('ne plante pas sur une série vide ou sans valeur', () => {
    expect(preparerCalendrier([]).picGlobal).toBeNull()
    expect(preparerCalendrier([point(200001, null)]).picParSaison.size).toBe(0)
  })
})

describe('légende et axe', () => {
  it('donne un libellé par couleur, à la française', () => {
    expect(libellesLegende(SEUILS_CALENDRIER.grippe)).toEqual(['< 50', '50', '100', '200', '400', '800', '≥ 1\u00a0600'])
  })
  it('place les douze mois de septembre à août', () => {
    const mois = debutsDeMois()
    expect(mois).toHaveLength(12)
    expect(mois[0].libelle).toBe('sept.')
    expect(mois[11].libelle).toBe('août')
    expect(mois[0].rang).toBeGreaterThanOrEqual(0)
    expect(mois[0].rang).toBeLessThan(1)
  })
})
