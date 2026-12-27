/** Pastille du statut d'un article : ✎ Brouillon, ⏳ Soumis, ✓ Publié, × Refusé (maquette 5), ○ Caché. */
import type { StatutArticle } from '../../api/types'

const STATUTS: Record<StatutArticle, { libelle: string; icone: string }> = {
  brouillon: { libelle: 'Brouillon', icone: '✎' },
  soumis: { libelle: 'Soumis', icone: '⏳' },
  publie: { libelle: 'Publié', icone: '✓' },
  refuse: { libelle: 'Refusé', icone: '×' },
  cache: { libelle: 'Caché', icone: '○' },
}

export default function PastilleStatut({ statut }: { statut: StatutArticle }) {
  const s = STATUTS[statut]
  return (
    <span className={`statut statut-${statut}`}>
      <span aria-hidden="true">{s.icone}</span> {s.libelle}
    </span>
  )
}
