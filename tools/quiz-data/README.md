# Données du Géo Quiz (public/quiz)

Scripts qui fabriquent les fichiers JSON du jeu à partir de Natural Earth 1:10m (domaine public),
fichier `ne_10m_admin_0_countries.geojson` (https://github.com/nvkelso/natural-earth-vector, dossier geojson).

Ordre (Python 3 + numpy), lancé depuis ce dossier, sorties copiées ensuite dans `public/quiz/` :

1. `python3 build.py <geojson> countries.json` : silhouettes des pays (projection centrée sur chaque pays).
2. `python3 augment.py` : capitales, micro-États.
3. `python3 build_extra.py <geojson>` : voisins, population et PIB (2019), carte du monde `world.json` (+ `places.txt`).
4. `python3 trivia.py` : monnaies, langues, indicatifs, domaines.
5. `python3 build_france.py <geojson>` : carte de France et villes (`france.json`).
6. `python3 build_history.py` : évènements historiques (`history.json`).
7. `python3 build_culture.py` : culture générale (`culture.json`, écrit directement dans `public/quiz/`), à partir des fichiers texte de `culture/`. À relancer après chaque correction.

Capitales, monnaies, langues, lieux et dates sont écrits à la main dans les scripts : c'est là qu'on les corrige.

## Questions de culture générale

`culture/qcm.txt`, `libre.txt`, `estim.txt` et `quisuis.txt` sont écrites à la main. Les fichiers `import_*.txt` viennent de
`import_open.py` (tri et nettoyage de deux bases libres) :

- OpenQuizzDB, https://www.openquizzdb.org (copie : https://github.com/Zeuh/OpenQuizzDB), licence CC BY-SA 4.0 ;
- QuizBot database, https://github.com/calumah/quizbot-database, licence CC BY 4.0.

Les questions ont été modifiées. `public/quiz/culture.json` et les `import_*.txt` sont donc diffusés sous CC BY-SA 4.0 ; le crédit
affiché en bas de la page « Défier » doit rester.

Corriger une question : modifier sa ligne, puis `python3 build_culture.py`. Écarter une question importée pour de bon : ajouter un
bout de son texte dans `culture/ecarter.txt`.

Pour corriger une question importée : ajouter une ligne `question d'origine => ligne corrigée` dans `culture/corrections.txt`, puis relancer `import_open.py` et `build_culture.py`.

## Défis (Associer, L'intrus, Tri éclair, Classement, Rafale)

Données écrites à la main dans `culture/familles.txt` (groupes pour L'intrus et Tri éclair), `paires.txt`, `rangs.txt` et `rafales.txt` ;
format rappelé en tête de chaque fichier. Puis `python3 tools/quiz-data/build_defis.py`, qui contrôle tout et écrit `public/quiz/defis.json`.
Le jeu (`public/quiz/defis.js`) tire une combinaison à chaque question et ajoute lui-même capitales, drapeaux, dates, superficies et populations.
« Lettres mêlées » et « Quitte ou double » reprennent les questions de « Réponse libre ».
