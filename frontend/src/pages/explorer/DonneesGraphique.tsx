/** « Voir les données » sous un graphique : le même contenu en tableau (lecteurs d'écran, clavier) et en CSV. */
import { useState } from 'react'
import { versCsv, type Cellule } from './csv'

interface Props {
  /** Nom du fichier CSV, sans extension. */
  fichier: string
  colonnes: string[]
  lignes: Cellule[][]
}

export default function DonneesGraphique({ fichier, colonnes, lignes }: Props) {
  const [ouvert, setOuvert] = useState(false)
  function telecharger() {
    const url = URL.createObjectURL(new Blob(['\ufeff', versCsv(colonnes, lignes)], { type: 'text/csv;charset=utf-8' }))
    const lien = document.createElement('a')
    lien.href = url
    lien.download = `${fichier}.csv`
    lien.click()
    URL.revokeObjectURL(url)
  }
  return (
    <details className="donnees-graphique" onToggle={(e) => setOuvert(e.currentTarget.open)}>
      <summary>Voir les données</summary>
      {ouvert && (
        <>
          <button type="button" className="lien-action" onClick={telecharger}>
            Télécharger en CSV
          </button>
          <div className="tableau-defilant" tabIndex={0} role="region" aria-label="Données du graphique">
            <table>
              <thead>
                <tr>
                  {colonnes.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lignes.map((ligne, i) => (
                  <tr key={i}>
                    {ligne.map((v, j) => (
                      <td key={j}>{v === null ? '–' : typeof v === 'number' ? v.toLocaleString('fr-FR') : v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </details>
  )
}
