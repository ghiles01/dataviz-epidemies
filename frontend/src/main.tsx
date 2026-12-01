import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { FournisseurAuth } from './auth/AuthContext'
import './index.css'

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
