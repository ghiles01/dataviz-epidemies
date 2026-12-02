import { describe, expect, it } from 'vitest'
import { decouperTexte } from './decouperTexte'

describe('decouperTexte', () => {
  it('coupe le texte à la ligne [graphique]', () => {
    expect(decouperTexte('## A\nTexte\n\n[graphique]\n\n## Limites')).toEqual({
      avant: '## A\nTexte\n\n',
      apres: '\n\n## Limites',
      marque: true,
    })
  })

  it('accepte un nom après les deux-points et ignore la casse', () => {
    expect(decouperTexte('a\n[Graphique: Sous-types 2008-2026]\nb').marque).toBe(true)
  })

  it('laisse le texte entier quand il n’y a pas de marqueur', () => {
    expect(decouperTexte('Le [graphique] au milieu d’une phrase')).toEqual({
      avant: 'Le [graphique] au milieu d’une phrase',
      apres: '',
      marque: false,
    })
  })

  it('retire les marqueurs suivants', () => {
    expect(decouperTexte('a\n[graphique]\nb\n[graphique]\nc')).toEqual({ avant: 'a\n', apres: '\nb\n\n\nc', marque: true })
  })
})
