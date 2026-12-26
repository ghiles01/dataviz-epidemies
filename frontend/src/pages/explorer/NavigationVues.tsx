/** Barre fixe de l'Explorer : passer d'une vue à l'autre sans faire défiler toute la page. */
import { useEffect, useState } from 'react'

const VUES = [
  { id: 'calendrier', nom: 'Calendrier' },
  { id: 'comparateur', nom: 'Comparer' },
  { id: 'covid', nom: 'Avant/après Covid' },
  { id: 'regions', nom: 'Régions' },
  { id: 'vaccination', nom: 'Vaccination' },
  { id: 'virus-vaccin', nom: 'Virus et vaccin' },
  { id: 'facteurs', nom: 'Synthèse' },
]

export default function NavigationVues() {
  const [active, setActive] = useState('calendrier')
  useEffect(() => {
    // Vue active : la dernière dont le haut est passé sous le premier tiers de l'écran.
    const suivre = () => {
      const passees = VUES.filter((v) => (document.getElementById(v.id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight / 3)
      setActive(passees[passees.length - 1]?.id ?? 'calendrier')
    }
    window.addEventListener('scroll', suivre, { passive: true })
    return () => window.removeEventListener('scroll', suivre)
  }, [])
  return (
    <nav className="navigation-vues" aria-label="Vues de l'Explorer">
      {VUES.map((v) => (
        <button
          key={v.id}
          type="button"
          className={v.id === active ? 'actif' : ''}
          aria-current={v.id === active ? 'true' : undefined}
          onClick={() => document.getElementById(v.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        >
          {v.nom}
        </button>
      ))}
    </nav>
  )
}
