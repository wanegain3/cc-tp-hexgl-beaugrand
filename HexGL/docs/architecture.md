# Architecture de HexGL — état actuel

> Décrit uniquement l'état actuel du projet, observé le 2026-12-01 sur le commit `8731dce` (« Modifs V5 »).
> Aucune solution n'est proposée ici. Les numéros de ligne renvoient aux fichiers tels qu'ils sont dans le dépôt.
> Méthode : lecture du code, inventaire des fichiers, vérification automatique des références d'assets, et deux vérifications à l'exécution (lancement du jeu dans Chrome, exécution de la suite QUnit). Les points marqués **[exécuté]** ont été constatés à l'exécution ; les autres sont issus de la lecture du code.

---

## 1. Stack et points d'entrée

| Élément | Valeur observée |
|---|---|
| Type d'application | Jeu de course 3D dans le navigateur, **site statique** (pas de build, pas de `package.json`, pas de serveur applicatif) |
| Rendu | WebGL via **Three.js** `50dev` (`libs/Three.dev.js`, build de développement non minifié) |
| Langage | JavaScript ES5 (style `var`, `prototype`) ; une partie des sources est en **CoffeeScript** (`bkcore.coffee/`, `launch.coffee`) |
| Audio | Web Audio API (`bkcore/Audio.js`), avec `AudioContext` ou `webkitAudioContext` |
| Espace de noms global | `window.bkcore` (sous-espaces `bkcore.threejs`, `bkcore.hexgl`, `bkcore.Utils`, `bkcore.Timer`…) |
| Point d'entrée HTML | `index.html` (charge les scripts dans un ordre imposé, lignes 85–130) |
| Point d'entrée JS | `launch.js` (version compilée de `launch.coffee`, CoffeeScript 1.7.1) |
| Version affichée | `'v1.0.1'` (`bkcore/hexgl/HexGL.js:9`), `HexGL v1.0.1-ffos` (`manifest.webapp`, `package.webapp`) |

**Fichiers racine notables** : `index.html`, `launch.js` / `launch.coffee`, `README.md`, `LICENSE` (CC BY-NC 3.0 pour les ressources, MIT annoncé), `manifest.webapp` et `package.webapp` (métadonnées Firefox OS), `cache.appcache`, `.htaccess`, `package.zip` (3,1 Mo, artefact packagé non examiné en détail).

---

## 2. Flux principal de lancement

Séquence observée, de l'ouverture de la page à la fin de course.

1. **Chargement de `index.html`** : feuilles `css/multi.css` et `css/fonts.css`, puis scripts dans l'ordre : `libs/` (Three, postprocessing, Leap, DAT.GUI, Stats, Detector), `bkcore.coffee/` (Timer, ImageData, Utils, contrôleurs tactile/orientation/manette), `bkcore/threejs/` (RenderManager, Shaders, Particles, Loader), `bkcore/Audio.js`, `bkcore/hexgl/` (HUD, RaceData, ShipControls, ShipEffects, CameraChase, Gameplay), `bkcore/hexgl/tracks/Cityscape.js`, `bkcore/hexgl/HexGL.js`, enfin `launch.js`. Un script Google Analytics (`ga.js`, compte `UA-26274524-4`) est injecté dans l'en-tête.
2. **Étape 1 — menu** (`#step-1`) : `launch.js` lit les paramètres d'URL via `bkcore.Utils.getURLParameter` pour quatre options (`controlType`, `quality`, `hud`, `godmode`). Chaque ligne du menu cycle sa valeur au clic. Le contrôle par défaut dépend de `Utils.isTouchDevice()`. Si WebGL est absent (`hasWebGL()`), le bouton Start est remplacé par un lien vers `get.webgl.org`.
3. **Étape 2 — aide** (`#step-2`) : image `css/help-<controlType>.png` ; un clic affiche l'étape 3.
4. **Étape 3 — chargement** (`#step-3`) : `init(...)` crée `new bkcore.hexgl.HexGL({...track: 'Cityscape'})`. Le constructeur crée le `WebGLRenderer` et le `RenderManager`, et enregistre la touche Échap (`reset()`).
5. **Chargement des assets** : `hexGL.load` délègue à `Cityscape.load`, qui appelle `bkcore.threejs.Loader.load` avec deux listes selon la qualité (voir §4). La barre de progression `#progressbar` est mise à jour à chaque élément.
6. **Construction** (`onLoad`) : `hexGL.init()` exécute `initHUD()`, `track.buildMaterials(quality)`, `track.buildScenes(this, quality)` (crée `ShipControls` et `CameraChase`, puis les scènes), et `initGameComposer()` (chaîne d'effets : ciel, modèle, bloom si qualité 3, vignettage hexagonal ou écran).
7. **Étape 4 — jeu** (`#step-4`) : `hexGL.start()` active la scène `game` et lance la boucle `requestAnimationFrame`. `initGameplay()` crée `bkcore.hexgl.Gameplay` (mode `timeattack` par défaut) et démarre les sons `bg` et `wind`.
8. **Compte à rebours** : `Gameplay.update` passe par les étapes 0 à 4, avec des délais de 1,5 s, plus 1 s de délai de départ quand le HUD est actif. Le HUD affiche « 3 », « 2 », « 1 », « Go ». `shipControls.active` ne passe à `true` qu'à « Go ». **[exécuté]** : environ 7,2 s après l'affichage de l'étape 4.
9. **Boucle de course** (`modes.timeattack`, `Gameplay.js`) : à chaque frame, enregistrement des données (`RaceData.tick`), lecture de la couleur de la carte d'analyse à la position du vaisseau (`checkPoint`, qui renvoie un numéro de checkpoint), comptage des tours (3 tours, `maxLaps`), et fin si le vaisseau est détruit (`shipControls.destroyed`).
10. **Fin** : `Gameplay.end(result)` passe à l'étape 100, puis après 2 s appelle `onFinish`. Le callback de `HexGL.initGameplay` coupe les contrôles et appelle `displayScore`.
11. **Écran de fin** : `displayScore` affiche le temps dans `#step-5` (`gameover`) et s'arrête (**branche gameover, voir §8**). Un clic sur `#step-5` recharge la page (`window.location.reload()`).

**Touches** : flèches haut (accélérer), gauche et droite (tourner), `A` et `D` (gâchettes gauche et droite, freins aérodynamiques selon l'écran d'aide), `E` (gâchette droite), Échap (`hexGL.reset()`, qui relance la course sans recharger) — `ShipControls.js:253-287`.

---

## 3. Principaux modules

Lignes indiquées d'après `wc -l`.

| Fichier | Lignes | Rôle |
|---|---:|---|
| `launch.js` / `launch.coffee` | 116 / 85 | Menu, options, enchaînement des étapes 1 à 5, instanciation de `HexGL` |
| `bkcore/hexgl/HexGL.js` | 446 | Orchestrateur : renderer, HUD, chaîne d'effets, chargement, fin de course, `displayScore`, réglages de difficulté (`tweakShipControls`) |
| `bkcore/hexgl/Gameplay.js` | 230 | Machine d'états de la course : compte à rebours, modes (`timeattack`, `survival`, `replay`), tours, checkpoints, fin |
| `bkcore/hexgl/ShipControls.js` | 806 | Physique du vaisseau (vitesse, dérive, collisions par lecture de pixels, bouclier, boost), entrées clavier/tactile/manette/Leap |
| `bkcore/hexgl/tracks/Cityscape.js` | 521 | Piste « Cityscape » : listes d'assets (deux qualités), matériaux, scènes, éclairage, emplacements |
| `bkcore/hexgl/HUD.js` | 269 | Affichage tête haute sur un canvas 2D (vitesse, bouclier, tours, chrono, messages) |
| `bkcore/hexgl/ShipEffects.js` | 186 | Effets visuels du vaisseau (particules, boosters) |
| `bkcore/hexgl/CameraChase.js` | 72 | Caméra qui suit le vaisseau (modes dont `ORBIT` utilisé en replay) |
| `bkcore/hexgl/RaceData.js` | 98 | Enregistrement et rejeu de la trajectoire (position + quaternion à chaque tick) |
| `bkcore/hexgl/Ladder.js` | 51 | Tableau des scores (chargement et affichage) — **non câblé, voir §8** |
| `bkcore/threejs/RenderManager.js` | 131 | Gestion des scènes nommées (`sky`, `game`) et de la scène courante |
| `bkcore/threejs/Loader.js` | 259 | Chargement asynchrone : textures, cubemaps, géométries JSON, images, analyseurs (ImageData), sons |
| `bkcore/threejs/Preloader.js` | 150 | Écran de préchargement (non utilisé par `launch.js`, voir §8) |
| `bkcore/threejs/Particles.js` | 190 | Système de particules |
| `bkcore/threejs/Shaders.js` | 949 | Shaders GLSL (normal, normal per-pixel, hexvignette, etc.) |
| `bkcore/Audio.js` | 141 | Lecture de sons : `addSound`, `play`, `stop`, `volume`, position d'écoute |
| `bkcore.coffee/Utils.js` | 250 | Utilitaires : `createNormalMaterial`, `projectOnScreen`, `getURLParameter`, `getOffsetTop`, `scrollTo`, `updateClass`, `request` (XHR), `isTouchDevice` |
| `bkcore.coffee/Timer.js` | 159 | Chronomètre (`start`, `pause`, `update`, `getElapsedTime`) et formatage (`msToTime`, `msToTimeString`) |
| `bkcore.coffee/ImageData.js` | 156 | Accès aux pixels d'une image (`getPixel`, versions bilinéaires) — sert à la collision et aux checkpoints |
| `bkcore.coffee/controllers/*.js` | — | Contrôleurs manette, orientation et tactile |

---

## 4. Assets

| Chemin | Contenu | Usage |
|---|---|---|
| `textures/` (39 fichiers) | Versions allégées : diffuse seul | Qualités **LOW et MID** (`quality < 2`, `Cityscape.js:47`) |
| `textures.full/` (39 fichiers) | Versions complètes : diffuse, specular, normal | Qualités **HIGH et VERY HIGH** (`quality ≥ 2`, `Cityscape.js:118-121`) |
| `geometries/` (10 fichiers `.js`) | Maillages au format JSON Three.js : vaisseau, piste, départ, gratte-ciels, bonus, boosters | Chargés par `Loader.loadGeometry` |
| `audio/` (5 fichiers `.ogg`, plus `LICENSE`) | `bg`, `crash`, `destroyed`, `boost`, `wind` | Enregistrés dans `Cityscape.js` (lignes 88-111) |
| `replays/cityscape-casual/` (1 fichier) | Trajectoire enregistrée | **Non référencé** par le code : le replay utilise `localStorage` (`race-<piste>-replay`) |
| `css/` | Polices BebasNeue, images d'aide et mobile, CSS multi-écrans, CSS tactile | Interface |
| `icon_32/64/128/256.png`, `favicon.png` | Icônes | Métadonnées |

**Vérification [exécuté]** : les 60 chemins d'assets référencés dans le code existent (script de contrôle sur `Cityscape.js`, `bkcore/` et `bkcore/threejs/`). La skybox `textures*/skybox/dawnclouds/` contient les six faces `nx`, `ny`, `nz`, `px`, `py`, `pz`.

**Analyse de collision et de checkpoints** : `track.cityscape.collision` (`textures/tracks/cityscape/collision.png` et sa version `textures.full/…`) et `track.cityscape.height` sont lus pixel par pixel par `ImageData`. La couleur du pixel sous le vaisseau détermine le checkpoint (`Gameplay.checkPoint`, `ShipControls.collisionCheck`). Toute modification de cette image modifie la logique de course.

---

## 5. Dépendances

### Bibliothèques embarquées (`libs/`)

| Fichier | Version / note | Chargé par |
|---|---|---|
| `Three.dev.js` | Three.js `REVISION "50dev"` (383 Ko, non minifié) | `index.html` |
| `Three.r53.js` | Three.js r53 (394 Ko) | **Seulement** `bkcore.coffee/tests.html` — pas le jeu |
| `ShaderExtras.js`, `postprocessing/*` | Passes d'effets (EffectComposer, RenderPass, BloomPass, ShaderPass, MaskPass) | `index.html` |
| `leap-0.4.1.min.js` | Contrôleur Leap Motion | `index.html` (utilisé si le mode Leap est choisi) |
| `DAT.GUI.min.js`, `Stats.js`, `Detector.js` | Outils de debug / détection WebGL | `index.html` |
| `Editor.html`, `Editor_files/` | Éditeur de niveaux (jQuery 1.8, Ace, KineticJS) | **Non chargé** par le jeu |

### Dépendances d'exécution

- **Navigateur** : WebGL obligatoire (sans fallback, sauf le message de `launch.js`) ; Web Audio ; `localStorage` (scores locaux et replay) ; `requestAnimationFrame`.
- **Serveur** : servir le jeu en **HTTP**. Le chargement des assets passe par XHR, donc `file://` ne fonctionne pas. **[exécuté]** : en `file://`, le menu passe à l'étape 2 puis le jeu reste bloqué à l'étape 1, sans erreur JavaScript.
- **Réseau externe** (optionnel) : `ga.js` (Google Analytics), liens de partage Twitter et Facebook dans `displayScore`, `og:image` pointant vers `hexgl.bkcore.com`.
- **Aucune dépendance npm**, aucun gestionnaire de paquets, aucun outil de build dans le dépôt.

---

## 6. Zones legacy à risque

- **Espace de noms global et ordre de chargement** : tout est attaché à `window.bkcore` par `var bkcore = bkcore || {}`. L'ordre des balises `<script>` d'`index.html` est une dépendance implicite (ex. `Utils` avant `Loader`, `HUD` avant `HexGL`). Aucun module n'est déclaré.
- **Double source** : `bkcore.coffee/` contient à la fois des `.coffee` et leurs `.js` compilés ; `bkcore/` est en JavaScript pur ; `launch.coffee` et `launch.js` coexistent. Aucun script de compilation n'est présent dans le dépôt pour régénérer les `.js`. La synchronisation entre `.coffee` et `.js` n'a pas été vérifiée.
- **Physique couplée au rendu** : la collision, les checkpoints et l'altitude reposent sur la lecture de pixels de textures (`ImageData`). Une modification d'image change le comportement sans changement de code.
- **Compte à rebours et chrono basés sur les frames** : `Gameplay.update` et `Timer` avancent avec la boucle de rendu. **[exécuté]** : le temps de jeu n'est pas égal au temps réel (le compte à rebours de 7 s dépend de la cadence d'affichage).
- **Dépendance au matériel graphique** : `Three.dev.js` (version `50dev`) expose des options (`physicallyBasedShading`, `gammaInput`, `gammaOutput`, `shadowMapSoft`, `shadowMapEnabled`) qui dépendent de cette révision. Le mode « très haut » (qualité 3) active ombres, bloom et shading physique.
- **Deux listes d'assets dupliquées** dans `Cityscape.js` (appels `lib.load` aux lignes 49 et 121) et deux blocs de matériaux (`buildMaterials`, lignes 197-250+). Toute nouvelle texture doit être ajoutée aux deux.
- **Dépendances de navigateur non testées** : seuls Chrome 158 (Windows) et Chromium headless ont été observés. Aucune autre plateforme n'a été vérifiée.
- **Manifeste et cache hors ligne** : voir §8 (`cache.appcache`, `manifest.webapp`).

---

## 7. Fonctions et modules testables automatiquement

### Suite QUnit existante (`formation/tests/`)

- **Fichiers** : `index.html` (page QUnit 2.26.0 locale), `browser-tests.js`, `vendor/`, `ci-chrome.sh`, `ci-chrome.bat`, `README.md`.
- **Périmètre** : `bkcore.Utils` uniquement. La page charge `../../bkcore.coffee/Utils.js`.
- **Tests présents** (4 tests, 7 assertions) :
  1. `updateClass` ajoute une classe ;
  2. `updateClass` supprime une classe ;
  3. `getOffsetTop` additionne les décalages parent/enfant (objets factices) ;
  4. `getURLParameter` lit `hexgl_poc` (le test dépend de l'URL courante, `index.html` ajoute `?hexgl_poc=ok`).
- **Exécution [exécuté]** : `node .claude/skills/run-hexgl/driver.mjs tests` → `status: pass`, 7 assertions, 0 échec.
- **Condition de réussite** (`browser-tests.js`, `QUnit.done`) : aucun échec et au moins 4 assertions.
- **Lancement manuel** : ouvrir `formation/tests/index.html` ; les scripts `ci-chrome.*` lancent Chrome en headless et lisent `data-test-status` (codes 0, 1, 2).

### Candidats sans test aujourd'hui

| Cible | Nature | Obstacle observé |
|---|---|---|
| `bkcore.Timer.msToTime`, `msToTimeString` | Fonctions pures de formatage | Aucun, à vérifier sur les valeurs limites |
| `bkcore.ImageData` (`getPixel`, `getPixelBilinear`, `getPixelF`, `getPixelFBilinear`) | Fonctions sur un tableau de pixels | Nécessite un objet image ou un `canvas` |
| `bkcore.hexgl.ShipControls` : `getSpeedRatio`, `getRealSpeedRatio`, `getShieldRatio`, `getBoostRatio`, `getShield`, `getPosition`, `getQuaternion` (l. 759-803) | Getters numériques | Dépendent de l'instance `ShipControls` (construite avec le contexte `HexGL`) |
| `bkcore.hexgl.RaceData` : `tick`, `applyInterpolated`, `export`, `import` | Logique d'enregistrement et d'interpolation | Dépend d'un objet `shipControls` (mockable : `getPosition`, `getQuaternion`, `teleport`) |
| `bkcore.hexgl.Gameplay` : `checkPoint`, `end`, `start` | Machine d'états | Dépend de `analyser`, `shipControls`, `hud` et de `THREE` |
| `bkcore.Utils.createNormalMaterial`, `projectOnScreen` | Création de matériau / projection | Dépendent de `THREE` ; `formation/tests/index.html` ne charge pas `Three.dev.js` |
| `bkcore.Utils.request`, `isTouchDevice`, `scrollTo` | XHR, navigateur | Dépendent du réseau ou du navigateur |
| `bkcore.Audio.*` | Web Audio | Dépend de `AudioContext` |
| `bkcore.hexgl.HUD` | Canvas 2D | Dépend du DOM et des images |

**Constat sur la testabilité** : les modules sont accessibles uniquement via `window.bkcore`, sans export ni injection de dépendances. Les tests doivent charger les scripts dans le bon ordre, et la suite QUnit n'inclut pas `Three.dev.js`.

---

## 8. Bugs, dettes et anomalies remarquables

Classés par zone. « Atteignable depuis le lancement » signifie : le chemin est exécuté avec les paramètres passés par `launch.js` (qualité, contrôle, HUD, `gameover: #step-5`).

### Bugs

1. **`JSON.Stringify` inexistant** — `bkcore/hexgl/HexGL.js:228`. L'API correcte est `JSON.stringify`. Vérifié : `typeof JSON.Stringify` vaut `undefined` (Node 24). Conséquence : si le chemin est atteint, un nouveau record local lève une `TypeError` avant l'affichage de `#finish`. **Non atteignable depuis le lancement** : `launch.js` passe `gameover: #step-5`, donc `displayScore` s'arrête avant (`HexGL.js` ~l.192, branche `gameover !== null`).
2. **Mauvais espace de noms dans `Ladder.js`** — `bkcore.Ladder` (lignes 20, 36, 42) au lieu de `bkcore.hexgl.Ladder`. `bkcore.Ladder` n'est défini nulle part dans le dépôt. Ligne 36 : `!bkcore.Ladder.global[track][mode] == undefined` compare `!x` à `undefined` (toujours faux, condition sans effet). **Non atteignable depuis le lancement** (voir point 1).
3. **Erreur dans le mode replay** — `bkcore/hexgl/Gameplay.js:101` : `self.end(self.result.REPLAY)`. `self.result` est un nombre ; la constante est dans `self.results`. Le mode replay n'est pas sélectionnable depuis `launch.js` (aucun paramètre `mode` n'est passé).
4. **Mode `survival` sans implémentation** — `Gameplay.js:22` : `'survival': null`. `this.modes[this.mode].call(this)` lèverait une `TypeError` si ce mode était choisi. Non sélectionnable depuis `launch.js`.
5. **Élément `id="finish"` absent de `index.html`** — `HexGL.js` (`displayScore`, branche non-gameover) utilise `getElementById("finish")` puis lit `dc.style` ; aucun élément `id="finish"` n'existe dans `index.html`. Même remarque que le point 1 : non atteignable depuis le lancement.
6. **Compte à rebours et chrono dépendants des frames** — voir §6. Comportement observé **[exécuté]**.
7. **Instructions du README non fonctionnelles** — `README.md` indique `chromium index.html` (ouverture en `file://`, qui bloque le jeu, voir §5) et `python -m SimpleHTTPServer` (Python 2). **[exécuté]** pour `file://` ; `python -m http.server` (Python 3) fonctionne.

### Manifeste et cache hors ligne

8. **`cache.appcache` référence des fichiers inexistants** — `bkcore/Timer.js`, `bkcore/ImageData.js`, `bkcore/Utils.js` (les fichiers existent dans `bkcore.coffee/`). Vérifié par script.
9. **Manifeste d'application non lié** — `index.html` ne contient pas d'attribut `manifest="cache.appcache"` ; le cache applicatif n'est donc pas activé par la page elle-même.
10. **`manifest.webapp` pointe vers `/index-mobile.html`** (`launch_path`), fichier absent du dépôt.
11. **Lien de déploiement absent** — `package.webapp` et `manifest.webapp` décrivent une application Firefox OS (2013), packagée dans `package.zip` (non examiné).

### Code mort, dette et bruit de débogage

12. **Fonction de simulation jamais appelée** — `Gameplay.js:106` (`simu`) fixe des temps figés (`[92300, 91250, 90365]`). Aucun appel dans le dépôt.
13. **Module de classement jamais chargé** — `Ladder.load` (`Ladder.js:14`) n'est appelé par aucun fichier ; `Utils.request("nothing", …)` lui sert de transport.
14. **Module de préchargement inutilisé** — `bkcore/threejs/Preloader.js` n'est référencé par aucun autre fichier du dépôt (vérifié par recherche de la chaîne `Preloader`) ; la barre de progression est gérée dans `launch.js`.
15. **Variable inutilisée** — `Ladder.js:44` : `m` est calculée puis jamais utilisée ; la boucle s'arrête à `l.length-1` (la dernière entrée est exclue).
16. **Instruction orpheline et champ inutilisé** — `HexGL.js:9` (`'v1.0.1';`, sans effet) ; `HexGL.js:20` (`this.a = window.location.href`, jamais lu hors d'un code commenté à la ligne 105).
17. **Textes de partage figés** — `HexGL.js:266-268` : « Cityscape » et `hexgl.bkcore.com` sont écrits en dur, même si la piste était paramétrable.
18. **Journaux de débogage en production** — `Cityscape.js:120` (`console.log('HIGH')`, à chaque chargement), `RaceData.js:98` (`console.log(this.data)` dans `import`, qui imprime toute la trajectoire), `ShipControls.js:680` (`console.log('GAMEOVER')`), `Gameplay.js:52` (`console.log("FINISH")` par défaut), `OrientationController.js:65` (`console.log("calbrate")`, faute de frappe dans le texte).
19. **Commentaire de collision « DIRTY GAMEOVER »** — `ShipControls.js:674`, dans la logique de collision par pixels.
20. **Code commenté** — `ShipControls.js:553, 625, 668` (`console.log` désactivés), `HexGL.js:105` (`if(this.a[15] == "o")`), `HexGL.js:356-359` (passe FXAA désactivée).
21. **Identifiant dupliqué** — `index.html` : `id="ctrl-help"` aux lignes 62 et 73.
22. **Vérification d'index tardive** — `RaceData.applyInterpolated` lit `this.data[this.seek]` (`RaceData.js:58`) avant de tester `this.seek < 0` (l. 62) ; `Loader.js` émet `console.warn("Unkown loader type.")` / `"Unkown file."` (faute de frappe, lignes 103, 133, 138, 149, 154).
23. **Journal de démarrage** — `launch.js:29, 36, 39` : affichage de chaque asset chargé en console (44 entrées à chaque démarrage).
24. **Avertissements WebGL à l'exécution** — **[exécuté]** : `WebGL: INVALID_OPERATION: getUniformLocation: program not linked` et `getAttribLocation: program not linked` apparaissent au démarrage (au moins 10 occurrences observées dans la session de lancement). Le jeu fonctionne malgré ces messages.
25. **Erreur réseau attendue** — **[exécuté]** : `Failed to load resource: net::ERR_FAILED` au chargement de `ga.js` lorsque le réseau ou le script est bloqué.

### Structure et doublons

26. **Double jeu d'assets** — `textures/` et `textures.full/` contiennent 39 fichiers chacun, avec des noms de chemins identiques (`Cityscape.js`, `load` et `buildMaterials`).
27. **Éditeur de niveaux et outils embarqués** — `libs/Editor.html` et `libs/Editor_files/` (dont `ace.js`, `jquery-1.8.js`, `kinetic.js`) ne sont pas chargés par le jeu.
28. **Fichiers de test hors suite principale** — `bkcore.coffee/tests.html` charge `Three.r53.js` ; son statut n'a pas été examiné.
29. **Scripts de test sous Windows et Linux** — `formation/tests/ci-chrome.sh` et `ci-chrome.bat`. Le script `.sh` utilise `--dump-dom` avec `--virtual-time-budget` ; le comportement du `.bat` n'a pas été exécuté.
30. **Stockage local non versionné** — les records (`score-<piste>-<mode>`) et le replay (`race-<piste>-replay`) sont stockés dans `localStorage` sans version de schéma.
31. **Analytics obsolètes** — `index.html` utilise `_gaq` / `ga.js` (API ancienne de Google Analytics, compte `UA-26274524-4`).
32. **Métadonnées sociales obsolètes** — `og:url` et `og:image` pointent vers `hexgl.bkcore.com` ; `fb:admins` est une valeur figée.

---

## 9. Ce qui n'a pas été examiné

- Le contenu de `package.zip` et de `bkcore.coffee/tests.html`.
- La logique interne de `ShipControls.js` (806 lignes) au-delà des fonctions listées, et les contrôleurs `controllers/*.js` (Leap, manette, tactile).
- La version `Three.r53.js`, sauf pour constater qu'elle n'est chargée que par `tests.html`.
- Les plateformes autres que Windows 11 + Chrome 158.
- Le contenu du dossier `formation/tickets/` et les spécifications en dehors du code.
