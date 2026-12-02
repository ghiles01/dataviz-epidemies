/** Carte « Validation (admin) » du tableau de bord : articles soumis à publier ou à refuser avec un commentaire. */
import { useState } from 'react'
import type { Article } from '../../api/types'

interface Props {
  articles: Article[]
  enCours: boolean
  surLire: (article: Article) => void
  surPublier: (article: Article) => void
  surRefuser: (article: Article, commentaire: string) => void
}

export default function ValidationAdmin({ articles, enCours, surLire, surPublier, surRefuser }: Props) {
  const [commentaires, setCommentaires] = useState<Record<number, string>>({})

  return (
    <div className="tdb-carte tdb-validation">
      <h2>Validation (admin)</h2>
      {articles.length === 0 && <p className="tdb-vide">Aucun article en attente.</p>}
      {articles.map((a) => {
        const commentaire = commentaires[a.id] ?? ''
        return (
          <div key={a.id} className="tdb-a-valider">
            <p>
              <button type="button" className="lien-bouton tdb-a-valider-titre" onClick={() => surLire(a)}>
                « {a.titre} »
              </button>{' '}
              — soumis par {a.auteurNom}
            </p>
            <label className="visuellement-cache" htmlFor={`commentaire-${a.id}`}>
              Commentaire pour l'auteur
            </label>
            <textarea
              id={`commentaire-${a.id}`}
              rows={3}
              placeholder="Commentaire pour l'auteur…"
              value={commentaire}
              onChange={(e) => setCommentaires((c) => ({ ...c, [a.id]: e.target.value }))}
            />
            <div className="tdb-boutons">
              <button type="button" className="bouton-vert" disabled={enCours} onClick={() => surPublier(a)}>
                ✓ Publier
              </button>
              <button
                type="button"
                className="bouton-refus"
                disabled={enCours || !commentaire.trim()}
                title={commentaire.trim() ? undefined : 'Un commentaire est nécessaire pour refuser'}
                onClick={() => surRefuser(a, commentaire.trim())}
              >
                × Refuser
              </button>
            </div>
          </div>
        )
      })}
      <p className="tdb-aide">Seul un administrateur publie ou refuse ; l'auteur voit le commentaire.</p>
    </div>
  )
}
