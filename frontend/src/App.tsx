import { lazy, Suspense, useEffect, useRef } from 'react'
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { RouteProtegee } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import Accueil from './pages/Accueil'
import Articles from './pages/Articles'
import Connexion from './pages/Connexion'
import Explorer from './pages/Explorer'
import Projet from './pages/Projet'
import Redaction from './pages/Redaction'
import TableauDeBord from './pages/TableauDeBord'

// Le détail d'un article embarque le moteur Markdown : il n'est téléchargé qu'à l'ouverture d'un article.
const ArticleDetail = lazy(() => import('./pages/ArticleDetail'))

const TITRES: Record<string, string> = {
  '/explorer': 'Explorer',
  '/articles': 'Articles',
  '/projet': 'Le projet',
  '/tableau-de-bord': 'Tableau de bord',
  '/connexion': 'Connexion',
}

export default function App() {
  // Chaque nouvelle page s'ouvre en haut (sinon le navigateur garde la position de la page précédente).
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const titre = TITRES[pathname]
    document.title = `${titre ? `${titre} · ` : ''}40 ans d'épidémies en France`
  }, [pathname])
  const { utilisateur, deconnexion } = useAuth()
  const navigate = useNavigate()
  // Déconnexion : on revient d'abord à l'accueil, puis on oublie le compte. Dans l'autre ordre, une page
  // protégée ouverte renverrait vers l'écran de connexion avant que la navigation n'ait lieu.
  const sortieDemandee = useRef(false)
  function seDeconnecter() {
    if (pathname === '/') return deconnexion()
    sortieDemandee.current = true
    navigate('/')
  }
  useEffect(() => {
    if (sortieDemandee.current && pathname === '/') {
      sortieDemandee.current = false
      deconnexion()
    }
  }, [pathname, deconnexion])

  // La page Connexion occupe tout l'écran, sans en-tête ni pied de page (maquette 6).
  if (pathname === '/connexion') return <Connexion />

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
          <NavLink to="/projet">Le projet</NavLink>
          <NavLink to="/tableau-de-bord">Tableau de bord</NavLink>
          {utilisateur ? (
            <span className="compte">
              <span className="compte-nom">{utilisateur.nom}</span>
              <button type="button" className="lien-bouton" onClick={seDeconnecter}>
                Déconnexion
              </button>
            </span>
          ) : (
            <NavLink to="/connexion">Connexion</NavLink>
          )}
        </nav>
      </header>
      {/* Le tableau de bord (trois colonnes) et un article (texte + graphiques) prennent plus de largeur. */}
      <main className={pathname === '/tableau-de-bord' || /^\/articles\/\d+/.test(pathname) ? 'large' : undefined}>
        <Routes>
          {/* Espace public */}
          <Route path="/" element={<Accueil />} />
          {/* key : un lien vers l'Explorer avec d'autres réglages recharge les vues avec ces réglages. */}
          <Route path="/explorer" element={<Explorer key={search} />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/projet" element={<Projet />} />
          <Route
            path="/articles/:id"
            element={
              <Suspense fallback={<p className="chargement">Chargement de l'article…</p>}>
                <ArticleDetail />
              </Suspense>
            }
          />
          {/* Espace des comptes : réservé aux utilisateurs connectés */}
          <Route
            path="/tableau-de-bord"
            element={
              <RouteProtegee>
                <TableauDeBord />
              </RouteProtegee>
            }
          />
          <Route
            path="/redaction"
            element={
              <RouteProtegee>
                <Redaction />
              </RouteProtegee>
            }
          />
        </Routes>
      </main>
      <footer className="pied">Données : réseau Sentinelles (Inserm, Sorbonne Université), Santé publique France, OMS.</footer>
    </>
  )
}
