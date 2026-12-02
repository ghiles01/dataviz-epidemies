import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { FournisseurAuth } from './auth/AuthContext'
import '@fontsource-variable/inter'
import './index.css'
// Essai d'interface épurée : retirer cette ligne pour revenir au style d'origine.
import './theme-epure.css'
// Variante fond blanc (graphiques sans cadre, cartes gris bleuté) : retirer cette ligne pour le fond gris bleuté.
import './theme-epure-blanc.css'

// HashRouter (adresses en /#/page) : fonctionne sur GitHub Pages sans configuration du serveur.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <FournisseurAuth>
        <App />
      </FournisseurAuth>
    </HashRouter>
  </StrictMode>,
)
