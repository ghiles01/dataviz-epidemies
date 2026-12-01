/**
 * Utilisateur connecté, partagé dans tout le site :
 * - <FournisseurAuth> : { utilisateur, jeton, connexion(), deconnexion() } ; le jeton est gardé dans le
 *   navigateur et vérifié au chargement avec GET /api/auth/moi (401 → déconnexion) ;
 * - <RouteProtegee> : renvoie vers #/connexion si personne n'est connecté.
 * Le crochet useAuth() est dans useAuth.ts.
 */
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ErreurApi } from '../api/client'
import { lireMoi, seConnecter } from '../api/redaction'
import type { Utilisateur } from '../api/types'
import { ContexteAuth } from './contexte'
import { useAuth } from './useAuth'

const CLE_JETON = 'dataviz-epidemies.jeton'

// localStorage peut être indisponible (navigation privée, stockage bloqué) : on ne plante jamais.
function lireJetonGarde(): string | null {
  try {
    return window.localStorage.getItem(CLE_JETON)
  } catch {
    return null
  }
}
function garderJeton(jeton: string | null) {
  try {
    if (jeton) window.localStorage.setItem(CLE_JETON, jeton)
    else window.localStorage.removeItem(CLE_JETON)
  } catch {
    // tant pis : la connexion durera le temps de l'onglet
  }
}

export function FournisseurAuth({ children }: { children: ReactNode }) {
  const [jeton, setJeton] = useState<string | null>(lireJetonGarde)
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null)
  const [verification, setVerification] = useState(() => lireJetonGarde() !== null)

  const deconnexion = useCallback(() => {
    garderJeton(null)
    setJeton(null)
    setUtilisateur(null)
  }, [])

  // Au chargement : le jeton gardé est-il encore valable ?
  useEffect(() => {
    const garde = lireJetonGarde()
    if (!garde) return
    lireMoi(garde)
      .then(setUtilisateur)
      .catch((e: unknown) => {
        if (e instanceof ErreurApi && e.statut === 401) deconnexion()
        // Sinon (serveur endormi, réseau) on garde le jeton : on réessaiera au prochain chargement.
      })
      .finally(() => setVerification(false))
  }, [deconnexion])

  const connexion = useCallback(async (email: string, motDePasse: string) => {
    const reponse = await seConnecter(email.trim(), motDePasse)
    garderJeton(reponse.jeton)
    setJeton(reponse.jeton)
    setUtilisateur(reponse.utilisateur)
  }, [])

  const valeur = useMemo(
    () => ({ utilisateur, jeton, verification, connexion, deconnexion }),
    [utilisateur, jeton, verification, connexion, deconnexion],
  )
  return <ContexteAuth.Provider value={valeur}>{children}</ContexteAuth.Provider>
}

/** Affiche son contenu seulement pour un utilisateur connecté (sinon : page Connexion). */
export function RouteProtegee({ children }: { children: ReactNode }) {
  const { utilisateur, verification } = useAuth()
  const location = useLocation()
  if (verification) return <p className="chargement">Vérification de la connexion…</p>
  if (!utilisateur) return <Navigate to="/connexion" replace state={{ depuis: location.pathname }} />
  return <>{children}</>
}
