import { createContext } from 'react'
import type { Utilisateur } from '../api/types'

export interface ValeurAuth {
  utilisateur: Utilisateur | null
  jeton: string | null
  /** true tant que le jeton gardé dans le navigateur n'a pas été vérifié auprès de l'API. */
  verification: boolean
  connexion: (email: string, motDePasse: string) => Promise<void>
  deconnexion: () => void
}

export const ContexteAuth = createContext<ValeurAuth | null>(null)
