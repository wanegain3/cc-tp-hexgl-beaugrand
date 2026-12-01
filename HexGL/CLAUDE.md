# HexGL — notes pour Claude

Jeu de course WebGL en JavaScript global (sans build, sans `package.json`). Architecture détaillée : `docs/architecture.md`.

## Tests

Suite QUnit sans Node.js dans `formation/tests/` (`index.html` + `browser-tests.js`, QUnit local dans `vendor/`). Commande depuis le dossier `HexGL/` :

- Windows (PowerShell) : `& '.\formation\tests\ci-chrome.bat'` — **exécutée** le 2026-12-01 : `TESTS_REUSSIS`, code 0.
- Windows (CMD) : `formation\tests\ci-chrome.bat`
- Linux : `bash formation/tests/ci-chrome.sh` — non exécutée sur cette machine.
- Manuel : ouvrir `formation/tests/index.html` dans un navigateur.

Codes de retour : `0` TESTS_REUSSIS, `1` TESTS_ECHOUES, `2` TESTS_IMPOSSIBLES. En cas d'échec, lire `formation/tests/rapport_erreur.html` (généré seulement en cas d'erreur).

Compteurs de référence (driver `.claude/skills/run-hexgl`, `node .claude/skills/run-hexgl/driver.mjs tests`) : 35 assertions, 0 échec.

Pour tester un nouveau module : ajouter son `<script>` dans `formation/tests/index.html` (avant `browser-tests.js`) et ses tests dans `browser-tests.js`. Ne pas lancer le jeu ni dépendre de WebGL dans les tests.

## Ce que protègent les tests

- **`bkcore.Utils`** : `updateClass` (ajout et suppression de classe), `getOffsetTop` (somme des décalages, et cas sans parent), `getURLParameter` (lecture de `hexgl_poc`, et `undefined` pour un paramètre absent), `isTouchDevice` (booléen utilisé par `launch.js` pour le contrôle par défaut).
- **`bkcore.Timer`** : décomposition h/m/s/ms (`msToTime`), formatage à zéros fixes (`msToTimeString`, `zfill`), état initial, `pause`, `update` inactif, `getElapsedTime`. Ces fonctions alimentent le chrono et l'écran de fin.
- **`bkcore.ImageData`** : lecture RGBA (`getPixel`), pixel nul hors image et sans image chargée, combinaison 24 bits (`getPixelF`). Ces fonctions servent à la carte de collision et aux checkpoints. Les tests utilisent un objet `pixels` fabriqué à la main, sans chargement d'image.

Les tests ne figent ni le logo, ni les couleurs, ni les textes : ils vérifient des valeurs numériques et des comportements.

## Captures de référence

Dans `formation/tests/captures/` :

- `01-ecran-accueil.png` : menu d'accueil (étape 1).
- `02-jeu-en-cours.png` : course en cours, quelques secondes après le « Go ».

Capturées le 2026-12-01 avec le driver : `node .claude/skills/run-hexgl/driver.mjs smoke` produit `out/01-menu.png` et `out/03-gameplay-acceleration.png`, copiés ensuite vers les noms ci-dessus. Les captures servent à vérifier le rendu après une modification graphique ; elles ne sont pas comparées automatiquement.

## Règles

- Pas de `package.json`, pas de `npm test`, pas de nouveau framework de test.
- Ne pas modifier le code fonctionnel pour faire passer un test.
