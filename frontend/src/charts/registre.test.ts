import { describe, expect, it } from 'vitest'
import { decrireAnalyse, estTypeGraphique, REGISTRE } from './registre'

describe('registre des graphiques', () => {
  it('décrit chaque type de graphique en une ligne', () => {
    expect(decrireAnalyse('comparateur', { maladie: 'grippe', zone: 'FR', saisonA: '2025-26', saisonB: '2014-15' })).toBe(
      'Comparateur · 2025-26 vs 2014-15 · grippe · France',
    )
    expect(decrireAnalyse('calendrier', { maladie: 'gastro', zone: '53', nomZone: 'Bretagne' })).toBe(
      'Calendrier · gastro · Bretagne',
    )
    expect(decrireAnalyse('nuage_croisement', { indicateur: 'couv65plus', saison: '2024-25' })).toBe(
      'Nuage · 13 régions · 65 ans et plus · 2024-25',
    )
    expect(decrireAnalyse('virus_vaccin', {})).toBe('Virus et vaccin · France')
  })

  it('remplace une config abîmée par les valeurs par défaut', () => {
    expect(REGISTRE.calendrier.lireConfig({ maladie: 'peste', zone: 12 })).toEqual({ maladie: 'grippe', zone: 'FR' })
    expect(REGISTRE.nuage_croisement.lireConfig({ indicateur: 'autre' }).indicateur).toBe('couv65plus')
  })

  it('signale un type inconnu sans planter', () => {
    expect(estTypeGraphique('camembert')).toBe(false)
    expect(estTypeGraphique('toString')).toBe(false)
    expect(decrireAnalyse('camembert', {})).toBe('Graphique inconnu (camembert)')
  })
})
