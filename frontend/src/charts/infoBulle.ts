/** Info-bulle HTML commune aux graphiques récents : titre, lignes de texte, placement dans le cadre. */
import * as d3 from 'd3'

export function creerInfoBulle(conteneur: HTMLElement) {
  const info = d3.select(conteneur).append('div').attr('class', 'info-bulle').attr('role', 'status').style('display', 'none')
  return {
    montrer(evenement: MouseEvent, titre: string, lignes: string[]) {
      info.selectAll('*').remove()
      info.append('div').attr('class', 'titre').text(titre)
      for (const l of lignes) info.append('div').text(l)
      info.style('display', null)
      const [cx, cy] = d3.pointer(evenement, conteneur)
      const n = info.node() as HTMLDivElement
      const gauche = cx + 16 + n.offsetWidth > conteneur.clientWidth ? cx - 16 - n.offsetWidth : cx + 16
      info
        .style('left', `${Math.max(0, gauche)}px`)
        .style('top', `${Math.min(Math.max(0, cy + 12), conteneur.clientHeight - n.offsetHeight)}px`)
    },
    cacher: () => void info.style('display', 'none'),
    retirer: () => void info.remove(),
  }
}
