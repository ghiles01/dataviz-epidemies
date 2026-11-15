# Contrats de l'API

`openapi.json` décrit toutes les routes de l'API et le format exact de leurs données.
Il est généré par le backend, jamais écrit à la main :

```
cd backend
python -c "import json; from app.main import app; print(json.dumps(app.openapi(), ensure_ascii=False, indent=2))" > ../contracts/openapi.json
```

À régénérer à chaque changement de route, et à relire dans la pull request :
c'est ce fichier qui garantit que le backend et le site parlent le même format.
