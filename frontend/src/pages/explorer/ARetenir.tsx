/** Phrase de conclusion affichée sous le titre d'une vue : ce qu'il faut voir dans le graphique. */
import type { ReactNode } from 'react'

export default function ARetenir({ children }: { children: ReactNode }) {
  return (
    <p className="a-retenir">
      <strong>À retenir</strong>
      <span>{children}</span>
    </p>
  )
}
