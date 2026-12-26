/** Messages affichés sous le bouton de connexion (docs/guides/03_page-connexion.md). */
import { ErreurApi } from '../api/client'

export const MESSAGE_ATTENTE = "Connexion… le serveur peut mettre jusqu'à une minute à se réveiller."

export function messageErreurConnexion(erreur: unknown, apiConfiguree: boolean): string {
  if (!apiConfiguree) return "L'API n'est pas configurée."
  if (erreur instanceof ErreurApi) {
    if (erreur.statut === 401) return 'Email ou mot de passe incorrect.'
    if (erreur.statut === 429) return 'Trop d’essais : réessayez dans quelques minutes.'
    if (erreur.statut === 422) return 'Adresse email invalide.'
  }
  // Pas de réponse (réseau, serveur endormi) ou erreur 5xx
  return 'Serveur indisponible, réessayez dans un instant.'
}
