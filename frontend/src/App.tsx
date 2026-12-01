import { useEffect } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Accueil from './pages/Accueil'
import ArticleDetail from './pages/ArticleDetail'
import Articles from './pages/Articles'
import Connexion from './pages/Connexion'
import Explorer from './pages/Explorer'
import Redaction from './pages/Redaction'
import TableauDeBord from './pages/TableauDeBord'

export default function App() {
  // Chaque nouvelle page s'ouvre en haut (sinon le navigateur garde la position de la page précédente).
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <header className="entete">
        <NavLink to="/" className="marque">
          <img src={`${import.meta.env.BASE_URL}logo-icone.svg`} alt="" width={36} height={36} />
          40 ans d'épidémies en France
        </NavLink>
        <nav>
          <NavLink to="/" end>
            Accueil
          </NavLink>
          <NavLink to="/explorer">Explorer</NavLink>
          <NavLink to="/articles">Articles</NavLink>
          <NavLink to="/tableau-de-bord">Tableau de bord</NavLink>
          <NavLink to="/connexion">Connexion</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          {/* Espace public */}
          <Route path="/" element={<Accueil />} />
          <Route path="/explorer" element={<Explorer />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/articles/:id" element={<ArticleDetail />} />
          <Route path="/connexion" element={<Connexion />} />
          {/* Espace des comptes : à protéger avec <RouteProtegee> (src/auth/AuthContext.tsx) */}
          <Route path="/tableau-de-bord" element={<TableauDeBord />} />
          <Route path="/redaction" element={<Redaction />} />
        </Routes>
      </main>
      <footer className="pied">Données : réseau Sentinelles (Inserm, Sorbonne Université), Santé publique France, OMS.</footer>
    </>
  )
}
