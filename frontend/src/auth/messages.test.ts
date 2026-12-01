import { describe, expect, it } from 'vitest'
import { ErreurApi } from '../api/client'
import { messageErreurConnexion } from './messages'

describe('messageErreurConnexion', () => {
  it('traduit chaque cas prévu par le guide', () => {
    expect(messageErreurConnexion(new ErreurApi(401, 'x'), true)).toBe('Email ou mot de passe incorrect.')
    expect(messageErreurConnexion(new ErreurApi(422, 'x'), true)).toBe('Adresse email invalide.')
    expect(messageErreurConnexion(new ErreurApi(503, 'x'), true)).toBe('Serveur indisponible, réessayez dans un instant.')
    expect(messageErreurConnexion(new TypeError('Failed to fetch'), true)).toBe('Serveur indisponible, réessayez dans un instant.')
    expect(messageErreurConnexion(new ErreurApi(0, 'x'), false)).toBe("L'API n'est pas configurée.")
  })
})
