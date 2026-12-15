/** Bouton qui copie l'adresse de la vue avec ses réglages (saisons, maladie, zone…), pour la partager ou la rouvrir telle quelle. */
import { useState } from 'react'
import { lienExplorer } from './lienExplorer'

export default function CopierLien({ vue, reglages }: { vue: string; reglages: Record<string, string | undefined> }) {
  const [etat, setEtat] = useState<'repos' | 'copie' | 'manuel'>('repos')
  const lien = lienExplorer(vue, reglages)

  function copier() {
    if (!navigator.clipboard) return setEtat('manuel')
    navigator.clipboard
      .writeText(lien)
      .then(() => {
        setEtat('copie')
        window.setTimeout(() => setEtat('repos'), 2000)
      })
      .catch(() => setEtat('manuel'))
  }

  return (
    <span className="copier-lien">
      <button type="button" className="lien-action" onClick={copier}>
        {etat === 'copie' ? 'Lien copié' : 'Copier le lien de cette vue'}
      </button>
      {etat === 'manuel' && (
        <input readOnly value={lien} aria-label="Lien de cette vue" onFocus={(e) => e.target.select()} autoFocus />
      )}
    </span>
  )
}
