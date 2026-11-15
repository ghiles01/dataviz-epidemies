# Installer et lancer le projet (Windows, PowerShell)

## 1. Prérequis

À installer une seule fois :

| Outil | Version | Vérifier avec |
|---|---|---|
| Git | récente | `git --version` |
| Docker Desktop | récente, **lancé** | `docker --version` |
| Node.js | 22 | `node --version` |
| Python | 3.12 (seulement pour lancer les tests hors Docker) | `python --version` |

## 2. Récupérer le dépôt

```powershell
cd $HOME\Documents
git clone https://github.com/TON_PSEUDO/dataviz-epidemies.git
cd dataviz-epidemies
```

## 3. Créer le fichier de configuration

```powershell
Copy-Item .env.example .env
```

Le fichier `.env` contient les mots de passe locaux. Il n'est jamais envoyé sur GitHub.

## 4. Lancer la base et l'API

```powershell
docker compose up -d --build
```

- `up -d` démarre les conteneurs en arrière-plan ;
- `--build` construit l'image de l'API (plus long la première fois).

Vérifier :
- http://localhost:8000/api/sante doit afficher `{"statut":"ok"}` ;
- http://localhost:8000/docs affiche toutes les routes de l'API.

En cas de problème : `docker compose logs backend`.

## 5. Lancer le site

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Ouvrir http://localhost:5173.

## 6. Lancer les tests (comme la CI sur GitHub)

```powershell
# Site
cd frontend
npm run lint
npm test
npm run build

# Backend
cd ..\backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
pytest -q
deactivate

# Pipeline
cd ..\pipeline
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
pytest -q
deactivate
```

## 7. Arrêter

```powershell
docker compose down
```

Les données de la base sont conservées. Pour tout effacer : `docker compose down -v`.
