/**
 * Bouton « Enregistrer comme analyse », sous chaque vue d'Explorer, visible seulement une fois connecté.
 * L'analyse garde le type de graphique et ses réglages (maladie, zone, saisons…) : elle réapparaît dans
 * le tableau de bord et peut être insérée dans un article.
 */
import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { creerAnalyse } from '../api/redaction'
import { decrireAnalyse, type ConfigsGraphiques, type TypeGraphique } from '../charts/registre'
import { useAuth } from '../auth/useAuth'

interface Props<T extends TypeGraphique> {
  typeGraphique: T
  config: ConfigsGraphiques[T]
  /** Titre proposé par défaut. */
  titre: string
}

export default function EnregistrerAnalyse<T extends TypeGraphique>({ typeGraphique, config, titre }: Props<T>) {
  const { utilisateur, jeton } = useAuth()
  const [ouvert, setOuvert] = useState(false)
  const [saisie, setSaisie] = useState(titre)
  const [etat, setEtat] = useState<'attente' | 'envoi' | 'ok' | string>('attente')

  if (!utilisateur || !jeton) return null
  const configBrute = config as unknown as Record<string, unknown>

  async function envoyer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    if (!jeton) return
    setEtat('envoi')
    try {
      await creerAnalyse(jeton, { titre: saisie.trim() || titre, typeGraphique, config: configBrute })
      setEtat('ok')
      setOuvert(false)
    } catch (e) {
      setEtat(e instanceof Error ? e.message : String(e))
    }
  }

  if (!ouvert)
    return (
      <div className="enregistrer-analyse">
        <button
          type="button"
          className="bouton-secondaire"
          onClick={() => {
            setSaisie(titre)
            setEtat('attente')
            setOuvert(true)
          }}
        >
          Enregistrer comme analyse
        </button>
        {etat === 'ok' && (
          <span className="succes" role="status">
            Analyse enregistrée, retrouvez-la dans le <Link to="/tableau-de-bord">tableau de bord</Link>.
          </span>
        )}
      </div>
    )

  return (
    <form className="enregistrer-analyse" onSubmit={envoyer}>
      <label>
        <span className="visuellement-cache">Titre de l'analyse</span>
        <input value={saisie} onChange={(e) => setSaisie(e.target.value)} maxLength={200} autoFocus />
      </label>
      <button type="submit" className="bouton-noir" disabled={etat === 'envoi'}>
        Enregistrer
      </button>
      <button type="button" className="bouton-secondaire" onClick={() => setOuvert(false)}>
        Annuler
      </button>
      <span className="note">{decrireAnalyse(typeGraphique, configBrute)}</span>
      {etat !== 'attente' && etat !== 'envoi' && etat !== 'ok' && (
        <span className="erreur" role="status">
          Échec : {etat}
        </span>
      )}
    </form>
  )
}
