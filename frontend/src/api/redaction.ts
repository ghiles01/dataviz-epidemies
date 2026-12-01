/** Routes réservées aux comptes : connexion, analyses, articles (création, soumission, validation).
 *  Pour l'instant : connexion et compte courant. */
import { appelApi } from './client'
import type { ReponseConnexion, Utilisateur } from './types'

export function seConnecter(email: string, motDePasse: string): Promise<ReponseConnexion> {
  return appelApi('/api/auth/connexion', { methode: 'POST', corps: { email, motDePasse } })
}

export function lireMoi(jeton: string): Promise<Utilisateur> {
  return appelApi('/api/auth/moi', { jeton })
}
