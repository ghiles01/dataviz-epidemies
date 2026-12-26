/**
 * Page Connexion (maquette 6, docs/guides/03_page-connexion.md) : écran partagé en deux,
 * présentation du projet à gauche, formulaire à droite. Pas d'en-tête du site sur cette page.
 * Après connexion : retour à la page demandée, sinon tableau de bord.
 */
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { MESSAGE_ATTENTE, messageErreurConnexion } from '../auth/messages'
import { API_CONFIGUREE } from '../config'

const ATOUTS = [
  { texte: 'Croiser incidence, vaccination et virus', couleur: '#9ec5f4' },
  { texte: 'Enregistrer ses analyses', couleur: '#f5a36c' },
  { texte: 'Publier des articles validés par un admin', couleur: '#7fdcc0' },
]

export default function Connexion() {
  const { utilisateur, connexion } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const destination = (location.state as { depuis?: string } | null)?.depuis ?? '/tableau-de-bord'

  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  // Déjà connecté (jeton gardé) : inutile de revoir le formulaire.
  if (utilisateur && !enCours) return <Navigate to={destination} replace />

  async function envoyer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    setErreur(null)
    // On lit les champs dans le formulaire lui-même : quand Chrome les remplit automatiquement,
    // React ne reçoit les valeurs qu'après un clic de l'utilisateur.
    const donnees = new FormData(evenement.currentTarget)
    const emailSaisi = String(donnees.get('email') ?? '').trim()
    const motDePasseSaisi = String(donnees.get('mot-de-passe') ?? '')
    if (!emailSaisi || !motDePasseSaisi) {
      setErreur("Saisissez l'e-mail et le mot de passe.")
      return
    }
    if (!API_CONFIGUREE) {
      setErreur(messageErreurConnexion(null, false))
      return
    }
    setEnCours(true)
    try {
      await connexion(emailSaisi, motDePasseSaisi)
      navigate(destination, { replace: true })
    } catch (e) {
      setErreur(messageErreurConnexion(e, true))
      setEnCours(false)
    }
  }

  return (
    <main className="connexion">
      <aside className="connexion-presentation">
        <div className="connexion-marque">
          <img src={`${import.meta.env.BASE_URL}logo-blanc.svg`} alt="" width={44} height={44} />
          40 ans d'épidémies en France
        </div>
        <div className="connexion-contenu">
          <p className="connexion-accroche">Comprendre ce qui rend un hiver d'épidémie plus ou moins fort.</p>
          <p>
            Quarante ans de surveillance du réseau Sentinelles, croisés avec la vaccination (Santé publique France) et
            les virus en circulation (OMS).
          </p>
          <ul className="connexion-atouts">
            {ATOUTS.map((a) => (
              <li key={a.texte}>
                <span className="pastille" style={{ background: a.couleur }} aria-hidden="true" />
                {a.texte}
              </li>
            ))}
          </ul>
        </div>
        <p className="connexion-projet">Projet Visualisation interactive de données — M2 Data Science, Lyon 1</p>
      </aside>

      <div className="connexion-formulaire">
        <form onSubmit={envoyer} noValidate>
          <h1>Espace analystes</h1>
          <p className="sous-titre">Connectez-vous pour accéder au tableau de bord.</p>

          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="mot-de-passe">Mot de passe</label>
          <input
            id="mot-de-passe"
            name="mot-de-passe"
            type="password"
            autoComplete="current-password"
            required
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
          />

          <button type="submit" disabled={enCours}>
            Se connecter
          </button>

          <p className="connexion-message" role="status" aria-live="polite">
            {enCours ? MESSAGE_ATTENTE : erreur && <span className="erreur">{erreur}</span>}
          </p>

          <p className="connexion-note">Les comptes sont créés par un administrateur.</p>
          <Link to="/" className="connexion-retour">
            ← Revenir aux visualisations publiques
          </Link>
        </form>
      </div>
    </main>
  )
}
