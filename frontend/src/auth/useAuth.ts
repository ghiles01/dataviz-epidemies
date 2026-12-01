import { useContext } from 'react'
import { ContexteAuth, type ValeurAuth } from './contexte'

/** Utilisateur connecté et actions de connexion ; à utiliser sous <FournisseurAuth>. */
export function useAuth(): ValeurAuth {
  const valeur = useContext(ContexteAuth)
  if (!valeur) throw new Error('useAuth doit être utilisé sous <FournisseurAuth>')
  return valeur
}
