# EngSimulator

Simulateurs techniques interactifs (interface en anglais) : hydraulique, pneumatique, électro-pneumatique, mécanique, résistance des matériaux, électricité, physique et atelier.

## Démarrer
Il faut Node 20 ou plus.

    npm install
    npx playwright install chromium   # une seule fois
    npm run check                     # tests, construction, contrôle dans le navigateur

Construire avec votre domaine : `npm run build -- https://votre-domaine`
Résultat : `dist/EngSimulator.html` (un fichier, hors ligne) et `dist/site/` (à héberger).

## Organisation

| Dossier | Contenu |
|---|---|
| `src/tools/<rubrique>/` | un fichier par calculateur |
| `src/tools/_shared/` | fonctions communes à plusieurs outils |
| `src/apps/` | les trois constructeurs de circuits |
| `src/core/`, `src/styles/`, `src/site/` | interface et présentation |
| `content/` | textes des pages |
| `tests/` | valeurs de référence, lois physiques, circuits, navigateur |
| `scripts/` | construction, rapport de vérification, nouvel outil |
| `docs/` | feuille de route et registre de vérification |

## Règles du projet
1. Aucun outil sans cas de référence et sa source.
2. `npm run check` doit passer avant de publier.
3. Ne jamais annoncer « validé » ce qui ne l'est pas : voir `docs/VERIFICATION.md`.
4. Contenu original uniquement : ne copier ni code, ni textes, ni dessins d'un autre site.

## Ajouter un outil
    npm run new-tool -- hyd mon-outil "Mon outil"
Puis écrire le calcul, les trois textes et le cas de référence.
