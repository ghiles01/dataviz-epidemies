/**
 * Carte « Comptes (admin) » du tableau de bord : liste des comptes et création d'un compte.
 * Il n'y a pas d'inscription libre : seul un administrateur crée les comptes (POST /api/auth/utilisateurs).
 */
import { type FormEvent, useEffect, useState } from 'react'
import { ErreurApi } from '../../api/client'
import { creerCompte, lireComptes } from '../../api/redaction'
import type { Role, Utilisateur } from '../../api/types'
import { useAuth } from '../../auth/useAuth'

const VIDE = { email: '', nom: '', motDePasse: '', role: 'analyste' as Role }

function messageErreur(e: unknown): string {
  if (e instanceof ErreurApi && e.statut === 409) return 'Un compte existe déjà avec cet email.'
  if (e instanceof ErreurApi && e.statut === 422) return 'Email invalide, ou mot de passe de moins de 8 caractères.'
  return e instanceof Error ? e.message : String(e)
}

export default function ComptesAdmin() {
  const { jeton } = useAuth()
  const [comptes, setComptes] = useState<Utilisateur[] | null>(null)
  const [erreurListe, setErreurListe] = useState<string | null>(null)
  const [ouvert, setOuvert] = useState(false)
  const [saisie, setSaisie] = useState(VIDE)
  const [envoi, setEnvoi] = useState(false)
  const [retour, setRetour] = useState<{ type: 'succes' | 'erreur'; texte: string } | null>(null)

  useEffect(() => {
    if (!jeton) return
    let actif = true
    lireComptes(jeton)
      .then((c) => actif && setComptes(c))
      .catch((e: unknown) => actif && setErreurListe(messageErreur(e)))
    return () => {
      actif = false
    }
  }, [jeton])

  async function envoyer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    if (!jeton) return
    if (saisie.motDePasse.length < 8) {
      setRetour({ type: 'erreur', texte: 'Le mot de passe doit faire au moins 8 caractères.' })
      return
    }
    setEnvoi(true)
    setRetour(null)
    try {
      const compte = await creerCompte(jeton, { ...saisie, email: saisie.email.trim(), nom: saisie.nom.trim() })
      setComptes((c) => [...(c ?? []), compte].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')))
      setRetour({
        type: 'succes',
        texte: `Compte ${compte.role} créé pour ${compte.email}. Transmettez-lui son mot de passe en privé.`,
      })
      setSaisie(VIDE)
      setOuvert(false)
    } catch (e) {
      setRetour({ type: 'erreur', texte: messageErreur(e) })
    } finally {
      setEnvoi(false)
    }
  }

  function changer<K extends keyof typeof VIDE>(cle: K, valeur: (typeof VIDE)[K]) {
    setSaisie((s) => ({ ...s, [cle]: valeur }))
  }

  return (
    <div className="tdb-carte tdb-comptes">
      <div className="tdb-carte-titre">
        <h2>Comptes (admin)</h2>
        {!ouvert && (
          <button
            type="button"
            className="lien-action"
            onClick={() => {
              setOuvert(true)
              setRetour(null)
            }}
          >
            + Nouveau
          </button>
        )}
      </div>

      {ouvert && (
        <form className="tdb-formulaire-compte" onSubmit={envoyer}>
          <label htmlFor="compte-email">E-mail</label>
          <input
            id="compte-email"
            type="email"
            required
            autoComplete="off"
            value={saisie.email}
            onChange={(e) => changer('email', e.target.value)}
          />
          <label htmlFor="compte-nom">Nom affiché</label>
          <input
            id="compte-nom"
            required
            maxLength={100}
            autoComplete="off"
            value={saisie.nom}
            onChange={(e) => changer('nom', e.target.value)}
          />
          <label htmlFor="compte-mot-de-passe">Mot de passe (8 caractères minimum)</label>
          <input
            id="compte-mot-de-passe"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={saisie.motDePasse}
            onChange={(e) => changer('motDePasse', e.target.value)}
          />
          <label htmlFor="compte-role">Rôle</label>
          <select id="compte-role" value={saisie.role} onChange={(e) => changer('role', e.target.value as Role)}>
            <option value="analyste">Analyste : rédige des articles</option>
            <option value="admin">Admin : valide les articles et crée les comptes</option>
          </select>
          <div className="tdb-boutons">
            <button type="submit" className="bouton-noir" disabled={envoi}>
              Créer le compte
            </button>
            <button type="button" className="bouton-secondaire" onClick={() => setOuvert(false)}>
              Annuler
            </button>
          </div>
        </form>
      )}
      {retour && (
        <p className={retour.type === 'erreur' ? 'erreur' : 'succes'} role="status">
          {retour.texte}
        </p>
      )}

      {erreurListe && <p className="erreur">Impossible de charger les comptes : {erreurListe}</p>}
      {!erreurListe && comptes === null && <p className="chargement">Chargement…</p>}
      <ul className="tdb-liste tdb-liste-comptes">
        {(comptes ?? []).map((c) => (
          <li key={c.id}>
            <span className="tdb-element-titre">{c.nom}</span>
            <span className="tdb-element-detail">{c.email}</span>
            <span className={`role role-${c.role}`}>{c.role === 'admin' ? 'Admin' : 'Analyste'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
