"""Crée et publie les 5 articles « découvertes » sur le site, avec leurs graphiques.

Usage (dans le dossier où se trouve ce fichier) :
    py publier_decouvertes.py

Le script demande l'email et le mot de passe du compte ADMIN (rien n'est enregistré), puis, pour chaque article :
crée ses analyses (graphiques), crée l'article, le soumet et le publie. Un article dont le titre existe déjà
est ignoré : on peut relancer le script sans créer de doublons.
Aucune bibliothèque à installer (Python 3.10 ou plus).
"""
import getpass
import json
import os
import sys
import time
import urllib.error
import urllib.request

API = os.environ.get("API", "https://dataviz-epidemies-api.onrender.com")
SITE = "https://ghiles01.github.io/dataviz-epidemies/#/articles"


def appel(methode: str, chemin: str, corps: dict | None = None, jeton: str | None = None, attente: int = 120):
    donnees = json.dumps(corps).encode() if corps is not None else None
    requete = urllib.request.Request(API + chemin, data=donnees, method=methode)
    requete.add_header("Content-Type", "application/json")
    if jeton:
        requete.add_header("Authorization", f"Bearer {jeton}")
    try:
        with urllib.request.urlopen(requete, timeout=attente) as reponse:
            texte = reponse.read().decode()
            return json.loads(texte) if texte else None
    except urllib.error.HTTPError as erreur:
        detail = erreur.read().decode(errors="replace")
        sys.exit(f"\nErreur {erreur.code} sur {methode} {chemin} : {detail}")


def analyse(titre: str, type_graphique: str, config: dict) -> dict:
    return {"titre": titre, "typeGraphique": type_graphique, "config": config}


FRANCE = {"zone": "FR", "nomZone": "France métropolitaine"}

ARTICLES = [
    {
        "titre": "La gastro a perdu son rendez-vous du Nouvel An",
        "chapeau": "Avant le Covid, le pic de gastro-entérite tombait presque toujours dans les deux premières semaines "
                   "de janvier. Depuis, ce pic a disparu, et les consultations ont baissé de 44 %.",
        "analyses": [
            analyse("Gastro : le total de chaque saison", "totaux", {"maladie": "gastro", **FRANCE}),
            analyse("Gastro : 35 ans de pics en janvier", "calendrier", {"maladie": "gastro", **FRANCE}),
            analyse("Gastro : 2016-17 face à 2024-25", "comparateur",
                    {"maladie": "gastro", **FRANCE, "saisonA": "2016-17", "saisonB": "2024-25"}),
        ],
        "texte": """La grippe est imprévisible : son pic peut tomber en décembre comme en mars. La gastro-entérite, elle, était réglée comme une horloge. Elle ne l'est plus.

## Un pic juste après les fêtes

De 1991-92 à 2019-20, le pic de gastro est tombé dans la **semaine 1 ou 2 de janvier pour 24 saisons sur 29**. Sur le calendrier, cela dessine une bande foncée verticale, au même endroit chaque année.

{graphique2}

## Depuis 2020 : plus une seule fois

Sur les six saisons suivantes, le pic n'est **jamais** tombé dans ces deux semaines. Il est arrivé mi-décembre, fin décembre, mi-janvier, fin janvier ou début février. En réalité, il n'y a presque plus de pic : 126 cas pour 100 000 habitants en médiane depuis 2021-22, contre 245 sur 2010-11 à 2018-19.

{graphique3}

## Près de deux fois moins de consultations

Le total d'une saison est passé de **6 699** cas pour 100 000 habitants en moyenne (2010-11 à 2018-19) à **3 744** depuis 2021-22, soit **−44 %**. Chacune des cinq dernières saisons est sous la plus faible des neuf saisons de référence. La baisse se voit dans les 13 régions, de −26 % en Nouvelle-Aquitaine à −57 % en Normandie.

[graphique]

## Le Covid n'explique pas tout

Le graphique montre aussi que la gastro **baissait déjà** depuis la fin des années 2000. Si on prolonge la tendance de 2010 à 2019, on attendait environ 4 640 en moyenne depuis 2021. On observe 3 744 : c'est encore 19 % de moins que prévu. Le Covid a donc sans doute accéléré une baisse commencée avant lui.

## Moins de malades, ou moins de consultations ?

Nos données ne permettent pas de trancher. Le réseau Sentinelles compte les patients qui vont chez leur généraliste. Deux explications sont possibles :

- **moins de contaminations**, par exemple grâce au lavage des mains ;
- **moins de consultations** pour une maladie qui passe souvent toute seule.

Un indice va dans le sens de la deuxième : fin novembre 2024, Santé publique France notait un niveau bas chez les généralistes, alors que SOS Médecins et les urgences étaient au même niveau que la saison précédente, près de leurs minimums. La baisse semble donc plus nette chez les généralistes, sans être absente ailleurs.

Sources : réseau Sentinelles ; [bulletin gastro-entérites de Santé publique France, 28 novembre 2024](https://www.santepubliquefrance.fr/sites/default/files/rdd/document/bullnat_gastro_20241128.pdf).""",
    },
    {
        "titre": "La grippe arrive d'abord en Île-de-France, mais frappe plus fort au sud-est",
        "chapeau": "Depuis 2007, l'épidémie a été en avance en Île-de-France 16 hivers sur 18. Pourtant, la région est "
                   "moins touchée que la région médiane.",
        "analyses": [
            analyse("Grippe : qui est touché en premier", "regions", {"maladie": "grippe", "mesure": "avance"}),
            analyse("Grippe : qui est le plus touché", "regions", {"maladie": "grippe", "mesure": "niveau"}),
        ],
        "texte": """Une épidémie de grippe ne commence pas partout en même temps. Nous avons cherché si l'ordre d'arrivée entre les régions change au hasard, ou s'il se répète.

## L'Île-de-France en avance 16 fois sur 18

Pour chaque hiver depuis 2007-08, nous avons calculé la date où la moitié des cas de la saison est atteinte dans chaque région. L'Île-de-France est en avance sur la région médiane **16 hivers sur 18**, de **4,6 jours** en général. Le hasard seul donnerait environ 9 hivers sur 18.

[graphique]

Pour les autres régions, l'ordre change beaucoup d'un hiver à l'autre. Survolez un point pour suivre le même hiver partout.

## Première touchée, pas la plus touchée

Le total de la saison raconte une autre histoire. L'Île-de-France est **11 % sous** la région médiane. Les régions les plus touchées sont **Auvergne-Rhône-Alpes** (28 % au-dessus) et **Provence-Alpes-Côte d'Azur** (26 % au-dessus).

{graphique2}

Arriver tôt et frapper fort sont donc deux choses différentes.

## Une explication possible : les déplacements

L'Île-de-France concentre les trains, les aéroports et les trajets domicile-travail. Une étude française de 2014, sur 25 épidémies suivies par le réseau Sentinelles, a trouvé un lien fort entre ces trajets quotidiens et la propagation de la grippe. Nos données vont dans ce sens, mais ne le prouvent pas.

## À lire avec prudence

- Cette avance est petite : moins d'une semaine.
- Elle n'est pas éternelle. De 1990 à 2007, elle était presque nulle. Les données régionales étaient aussi moins complètes à cette époque.
- Depuis le Covid, l'Île-de-France est encore en avance 4 hivers sur 5, mais cinq hivers, c'est peu.
- Les chiffres régionaux reposent sur peu de médecins : une partie des écarts de niveau peut venir de la mesure.

Sources : réseau Sentinelles ; [Charaudeau, Pakdaman et Boëlle, PLOS ONE, 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC3886984/).""",
    },
    {
        "titre": "En décembre, impossible de deviner la force de l'hiver",
        "chapeau": "Le niveau de grippe début décembre ne dit presque rien du pic à venir. Sauf quand l'épidémie est "
                   "déjà lancée.",
        "analyses": [
            analyse("Début décembre et pic final", "decembre", {}),
            analyse("Grippe : 2014-15 face à 2023-24", "comparateur",
                    {"maladie": "grippe", **FRANCE, "saisonA": "2014-15", "saisonB": "2023-24"}),
        ],
        "texte": """Chaque mois de décembre, la même question revient : la grippe sera-t-elle forte cette année ? Nous avons regardé si le début de l'hiver permet de répondre.

## Le test

Pour chaque hiver, nous avons comparé le niveau moyen des semaines 48 à 50 (de fin novembre à mi-décembre) avec le pic atteint plus tard. Nous avons gardé les **36 hivers** dont le pic arrive après ces semaines, sinon la réponse serait déjà dans la question.

[graphique]

## Presque aucun lien

Sur les 26 hivers depuis 1997-98, la corrélation de rangs est de **0,01** : autant dire zéro. Sur les 36 hivers, elle est de 0,28, un lien trop faible pour se distinguer du hasard.

Deux exemples opposés :

- début décembre 2014, la grippe est très basse (54 cas pour 100 000 habitants), puis le pic monte à **827** ;
- début décembre 2023, elle est quatre fois plus haute (211), et le pic s'arrête à **324**.

{graphique2}

## L'exception : une épidémie déjà lancée

Trois hivers sont à part, en haut à droite : 1989-90, 1995-96 et 1996-97. La grippe dépassait déjà 650 début décembre, et le pic a suivi dès la semaine 51, au-dessus de 1 100. Dans ce cas, décembre annonce bien un hiver fort, mais l'épidémie avait déjà commencé.

## Un hiver calme n'annonce pas une revanche

On entend aussi qu'après un hiver calme, le suivant sera fort. Entre 1985 et 2020, le lien entre le pic d'un hiver et celui du suivant est faible (−0,17) et ne se distingue pas du hasard.

## Et cet hiver ?

Le trait orange montre l'hiver 2026-27 : 195 cas pour 100 000 en moyenne sur ces trois semaines. Avec un niveau de départ proche (de 166 à 261), les hivers passés ont eu des pics allant de **324 à 922**. Personne ne peut donc conclure à partir de décembre seul.

Source : réseau Sentinelles. Depuis mars 2020, la grippe est estimée autrement : les hivers récents se comparent avec prudence aux anciens.""",
    },
    {
        "titre": "Virus, vaccin, vaccination, calendrier : aucun facteur seul n'explique un hiver fort",
        "chapeau": "Nous avons mis 17 hivers face à quatre explications possibles. Aucune ne suffit, et c'est une "
                   "vraie réponse.",
        "analyses": [
            analyse("Quatre facteurs face au pic", "facteurs", {"mesure": "pic"}),
            analyse("Quatre facteurs face au total de la saison", "facteurs", {"mesure": "cumul"}),
        ],
        "texte": """C'est la question de départ de ce site : qu'est-ce qui rend un hiver de grippe plus ou moins fort ? Voici les quatre explications les plus souvent citées, testées ensemble sur les 17 hivers de 2008-09 à 2025-26. L'hiver 2020-21, presque sans grippe à cause du Covid, est exclu.

[graphique]

## Quatre facteurs, quatre liens faibles

Un coefficient r proche de 1 ou −1 indique un lien fort ; proche de 0, pas de lien. Avec 17 hivers, il faut dépasser environ 0,48 pour se distinguer du hasard.

- **Efficacité du vaccin** : r = −0,04.
- **Moment du pic** : r = −0,18.
- **Vaccination des 65 ans et plus** : r = 0,33 (16 hivers). Ce lien positif ne veut pas dire que vacciner aggrave la grippe : la couverture et les pics étaient simplement tous les deux plus hauts vers 2008-2010.
- **Virus dominant** : le pic médian est de 452 quand H3N2 domine, contre 325 pour H1N1. L'écart existe, mais les deux groupes se chevauchent : il y a des hivers H3N2 calmes et des hivers H1N1 forts.

## Et si on change de mesure ?

Un hiver peut avoir un pic modéré mais durer longtemps. L'hiver 2024-25 est **23e sur 41 par son pic, mais 6e par son total**. Nous avons donc refait le test avec le total de la saison. La conclusion est la même : aucun lien ne dépasse le seuil.

{graphique2}

## Ce que ça veut dire

Un hiver fort vient probablement de **plusieurs causes à la fois** : le virus, l'immunité laissée par les hivers précédents, la météo, les contacts entre personnes. Avec 17 hivers, on ne peut pas mesurer la part de chacune. C'est pour cela que nous ne proposons pas de modèle de prévision.

## Ce que ça ne veut pas dire

Ces résultats **ne disent pas que le vaccin est inutile**. Nous comparons des hivers, pas des personnes vaccinées et non vaccinées. Les études faites pour cela mesurent une protection de 19 à 60 % selon les saisons. Et ne pas trouver de lien sur 17 hivers ne prouve pas qu'il n'existe pas.

Sources : réseau Sentinelles, OMS FluNet, Santé publique France, CDC (efficacité mesurée aux États-Unis).""",
    },
    {
        "titre": "Gastro : pourquoi toujours la Provence et les Hauts-de-France ?",
        "chapeau": "Hiver après hiver, les mêmes régions sont en tête. Un classement si stable qu'il a survécu au Covid.",
        "analyses": [
            analyse("Gastro : qui est le plus touché", "regions", {"maladie": "gastro", "mesure": "niveau"}),
            analyse("Varicelle : qui est le plus touché", "regions", {"maladie": "varicelle", "mesure": "niveau"}),
        ],
        "texte": """La gastro-entérite touche toute la France chaque hiver, mais pas de la même façon. Et la carte ne change presque pas.

## Deux régions presque toujours sur le podium

Sur les 18 hivers étudiés depuis 2007-08 (sans 2020-21), **Provence-Alpes-Côte d'Azur** est dans les trois régions les plus touchées **15 fois**, dont 10 fois première. Les **Hauts-de-France** y sont **14 fois**.

[graphique]

En général, la Provence est 48 % au-dessus de la région médiane, et les Hauts-de-France 32 % au-dessus. À l'opposé, la Bourgogne-Franche-Comté est 31 % en dessous, et n'est jamais montée sur le podium.

## Un classement qui a résisté au Covid

Depuis le Covid, les consultations pour gastro ont presque été divisées par deux. Pourtant, l'ordre des régions est resté presque le même : la corrélation entre les classements d'avant et d'après est de **0,80**.

## Le nord aussi en tête pour la varicelle

Les Hauts-de-France sont aussi la région la plus touchée par la varicelle, une maladie d'enfants. La Provence, elle, est moins loin devant.

{graphique2}

## Des pistes, pas de preuve

Nos données montrent le classement, pas sa cause. Plusieurs explications sont possibles :

- la part de jeunes enfants dans la population ;
- la densité, qui facilite les contacts ;
- l'habitude de consulter, plus ou moins forte selon les régions ;
- le petit nombre de médecins participants par région, qui peut créer un écart durable si ces médecins ont une patientèle particulière.

Pour trancher, il faudrait ajouter l'âge de la population et le nombre de médecins par région. C'est une suite possible de ce projet.

Source : réseau Sentinelles (Inserm, Sorbonne Université).""",
    },
]


def main() -> None:
    print("Réveil de l'API (jusqu'à une minute si elle dormait)…")
    appel("GET", "/api/sante", attente=150)
    email = input("Email du compte admin : ").strip()
    mot_de_passe = getpass.getpass("Mot de passe (ne s'affiche pas) : ")
    connexion = appel("POST", "/api/auth/connexion", {"email": email, "motDePasse": mot_de_passe})
    jeton, compte = connexion["jeton"], connexion["utilisateur"]
    if compte["role"] != "admin":
        sys.exit("Ce compte n'est pas admin : il ne peut pas publier.")
    print(f"Connecté : {compte['nom']} (admin)\n")

    existants = {a["titre"] for a in appel("GET", "/api/redaction/articles", jeton=jeton)}
    # Publiés du dernier au premier : le plus récent passe « à la une », c'est donc le premier de la liste.
    for article in reversed(ARTICLES):
        if article["titre"] in existants:
            print(f"Déjà présent, ignoré : {article['titre']}")
            continue
        ids = [appel("POST", "/api/analyses", a, jeton)["id"] for a in article["analyses"]]
        texte = article["texte"]
        for i, numero in enumerate(ids[1:], start=2):
            texte = texte.replace("{graphique%d}" % i, f"[graphique:{numero}]")
        cree = appel("POST", "/api/redaction/articles",
                     {"titre": article["titre"], "chapeau": article["chapeau"], "texte": texte, "analyseId": ids[0]},
                     jeton)
        appel("POST", f"/api/redaction/articles/{cree['id']}/soumettre", jeton=jeton)
        appel("POST", f"/api/redaction/articles/{cree['id']}/publier", jeton=jeton)
        print(f"Publié (n° {cree['id']}, {len(ids)} graphique(s)) : {article['titre']}")
        time.sleep(1.5)
    print(f"\nTerminé. Les articles sont sur {SITE}")


if __name__ == "__main__":
    main()
