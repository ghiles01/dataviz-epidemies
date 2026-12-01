/**
 * Place du graphique dans le texte d'un article : la première ligne « [graphique] » (ou « [graphique: …] »)
 * marque l'endroit où il s'insère. Sans cette ligne, le graphique vient après le texte.
 */
const MARQUEUR = /^[ \t]*\[graphique(?::[^\]\n]*)?\][ \t]*$/gim

export interface TexteDecoupe {
  avant: string
  apres: string
  /** true si le texte contenait une ligne [graphique]. */
  marque: boolean
}

export function decouperTexte(texte: string): TexteDecoupe {
  const morceaux = texte.split(MARQUEUR)
  if (morceaux.length === 1) return { avant: texte, apres: '', marque: false }
  // Les marqueurs suivants (un seul graphique par article) sont simplement retirés.
  const [avant, ...reste] = morceaux
  return { avant, apres: reste.join('\n'), marque: true }
}
