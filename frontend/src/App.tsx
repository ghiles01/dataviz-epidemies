import { NavLink, Route, Routes } from 'react-router-dom'
import Accueil from './pages/Accueil'
import ArticleDetail from './pages/ArticleDetail'
import Articles from './pages/Articles'
import Connexion from './pages/Connexion'
import Explorer from './pages/Explorer'
import Redaction from './pages/Redaction'
import TableauDeBord from './pages/TableauDeBord'

export default function App() {
  return (
    <>
      <header className="entete">
        <NavLink to="/" className="marque">
          <img src={`${import.meta.env.BASE_URL}logo-icone.svg`} alt="" width={36} height={36} />
          40 ans d'épidémies en France
        </NavLink>
        <nav>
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
