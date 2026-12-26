/// <reference types="node" />
/** Les chiffres cités dans les articles, recalculés avec les données du site. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Incidence, IndicateurSaison, Zone } from '../api/types'
import { preparerDecembre, spearman } from './decembre'
import { preparerRegions } from './regions'
import { comparerPeriodes, preparerTotaux } from './totaux'

const lire = <T,>(nom: string) => JSON.parse(readFileSync(`public/donnees/${nom}.json`, 'utf-8')) as T
// Jusqu'à 2025-26 : le test reste vrai quand de nouvelles saisons s'ajoutent.
const indicateurs = lire<IndicateurSaison[]>('indicateurs-saison').filter((i) => i.saison <= '2025-26')
const grippe = lire<Incidence>('incidence-grippe')
const noms = new Map(lire<Zone[]>('zones').map((z) => [z.code, z.nom]))
const completes = new Set(indicateurs.filter((i) => i.maladie === 'grippe' && i.zone === 'FR' && i.complete).map((i) => i.saison))

describe('découvertes', () => {
  it('gastro : environ −44 % après le Covid, toutes les saisons sous le minimum', () => {
    const c = comparerPeriodes(preparerTotaux(indicateurs, 'gastro', 'FR'))
    expect(c?.variation).toBeCloseTo(-0.44, 1)
    expect(c?.toutesSousMinimum).toBe(true)
  })
  it('grippe : Île-de-France en avance presque chaque hiver, sans être la plus touchée', () => {
    const avance = preparerRegions(grippe, noms, 'avance', completes)
    expect(avance[0].nom).toBe('Île-de-France')
    expect(avance[0].hivers).toHaveLength(18)
    expect(avance[0].hivers.filter((h) => h.valeur < -0.05).length).toBeGreaterThanOrEqual(15)
    const niveau = preparerRegions(grippe, noms, 'niveau', completes)
    expect(niveau.find((l) => l.nom === 'Île-de-France')?.mediane).toBeLessThan(0.95)
  })
  it('décembre : pas de lien depuis 1997', () => {
    const { hivers } = preparerDecembre(grippe.zones.FR, indicateurs)
    expect(hivers).toHaveLength(36)
    const recents = hivers.filter((h) => h.saison > '1997')
    expect(Math.abs(spearman(recents.map((h) => [h.decembre, h.pic])) as number)).toBeLessThan(0.1)
  })
})
