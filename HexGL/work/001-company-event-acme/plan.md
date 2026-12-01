# Plan technique — personnalisation ACME de l'écran d'accueil

- **Statut** : plan validé, non implémenté
- **Spec de référence** : `work/001-company-event-acme/spec.md`
- **Architecture de référence** : `docs/architecture.md` (commit `8731dce`)

---

## 1. Objectif

Remplacer le branding HexGL de l'écran d'accueil (étape 1) par le branding ACME défini dans la spec : logo sur plaque blanche, message « Bienvenue au ACME Racing Challenge », palette de la charte, bouton « Démarrer la course ». Le gameplay ne change pas.

## 2. État actuel et architecture concernée

- L'écran d'accueil est dans `index.html` (`#step-1`, lignes 46-60) et dans `css/multi.css`. Il est affiché avant tout code de jeu.
- Le titre est une image de fond CSS : `#title { background: url('title.png') }` (`css/multi.css`, ligne 90). Le fond est `#global { background: url('bg.jpg') }` (ligne 65).
- Les libellés « Controls / Quality / HUD / Godmode » sont écrits par `launch.js` (tableau `s`, ligne 49). Ce ne sont pas des éléments de branding : ils restent inchangés.
- Le bouton `#start` (`index.html:52`) est un `div` dont le clic est câblé dans `launch.js:109`. Son `id` doit donc être conservé. Si WebGL est absent, `launch.js:104` remplace son texte.
- `launch.js` et tout le code de jeu sont hors périmètre.

## 3. Approche technique

1. **Un seul point de configuration : `branding.js`**, nouveau fichier ES5 sans dépendance, chargé dans `index.html` juste avant `launch.js`. Il contient un objet `BRANDING` (textes, logo, couleurs).
2. **Application au chargement** : une petite fonction du même fichier pose les textes (`textContent`), la source et le texte alternatif du logo, et les couleurs sous forme de propriétés CSS (`--brand-bg`, `--brand-accent`, etc.) sur `document.documentElement`. Le script est en bas de `body`, donc le DOM existe déjà.
3. **Styles** : `css/multi.css` utilise `var(--brand-…)` pour les couleurs de l'écran d'accueil. L'image de titre est remplacée par un `<img id="brand-logo">` dans une plaque blanche. Les couleurs en dur (`#f66439`, `#4190bb`, `#f8854b !important`) sont supprimées ou remplacées.
4. **Logo** : copie de `formation/identite/logo.png` vers `css/acme-logo.png`, sans modification. Le fichier source reste en place.
5. **Fond** : `bg.jpg` est **conservé** s'il est sombre, validé par l'utilisateur. Sinon, la couleur `--brand-bg` le remplace. Le contrôle se fait à l'étape 2.
6. **Textes** : `#start` reçoit le libellé « Démarrer la course », la ligne de message `#brand-welcome` est ajoutée sous le logo, et le texte alternatif du logo est « ACME Racing Challenge ».

## 4. Fichiers et modules impactés

| Fichier | Changement |
|---|---|
| `branding.js` (nouveau) | Configuration `BRANDING` et application au DOM |
| `index.html` | `<script src="branding.js">` avant `launch.js` ; ajout de `#brand-logo` et `#brand-welcome` dans `#step-1` |
| `css/multi.css` | Variables de couleur, plaque blanche, suppression du fond `title.png`, couleurs du bouton et du survol |
| `css/acme-logo.png` (nouveau) | Copie du logo |
| `css/title.png` | Conservé, plus référencé sur l'écran d'accueil |
| `css/bg.jpg` | Conservé ; utilisé si le contrôle de l'étape 2 confirme qu'il est sombre |

Non touchés : `launch.js`, `bkcore/`, `bkcore.coffee/`, `libs/`, `textures*/`, `geometries/`, `audio/`, `css/help-*.png`, `formation/tests/`.

## 5. Structure des données de branding

```js
var BRANDING = {
  name: 'ACME',
  welcome: 'Bienvenue au ACME Racing Challenge',
  startLabel: 'Démarrer la course',
  logo: { src: 'css/acme-logo.png', alt: 'ACME Racing Challenge' },
  colors: {
    bg: '#08090D', accent: '#7628FF', accentDigital: '#315BFF',
    cyan: '#00C4E8', text: '#FFFFFF', surface: '#E6E8EE'
  }
};
```

Le dégradé `#7628FF → #315BFF` est écrit en CSS à partir de `accent` et `accentDigital`.

## 6. Décisions techniques principales

- **Variables CSS** : les couleurs ne sont définies qu'une fois, dans `branding.js`. Les navigateurs récents (Chrome) gèrent les variables CSS. Le Firefox OS de 2013 du dépôt n'est pas une cible vérifiée (architecture §6).
- **Pas de valeur de repli CSS** : dupliquer les couleurs irait contre le point de configuration unique. En contrepartie, si `branding.js` échoue, l'écran d'accueil perd ses couleurs. Le risque est faible, car le script est chargé en fin de `body` et l'étape 3 le contrôle.
- **Pas de nouvelle police** : BebasNeue est conservée (charte §2, intégration legacy).
- **Plaque blanche en CSS**, sans modifier le logo (charte §1 : pas d'ombre ni de contour).
- **Texte alternatif** : si le logo ne charge pas, le navigateur affiche « ACME Racing Challenge ». Le message d'accueil contient aussi le nom.
- **`id` conservés** (`start`, `step-1`, `s-quality`, etc.) pour ne pas toucher `launch.js`.

## 7. Risques et compatibilité

- **Ouverture en `file://`** : ne fonctionne déjà pas (architecture §5). Le plan suppose un serveur HTTP.
- **Cache** : `cache.appcache` n'est pas lié à la page (architecture §8, point 9). Un rechargement forcé suffit.
- **Taille du logo** : `logo.png` fait 2172 × 724 px en RGBA. Son poids sera vérifié avant livraison. Une version redimensionnée proportionnellement, sans déformation, pourra être produite si besoin.
- **Mode sans WebGL** : `launch.js:104` remplace le texte de `#start`. Le style de la charte doit rester valable pour ce message.
- **Régression sur le jeu** : faible, car la modification ne touche que `#step-1`, `#global`, `#title` et `#menu`, qui ne sont pas utilisés en course (`#step-4`).
- **Échec de `branding.js`** : le menu garde les textes HTML de départ. Ces textes sont donc à conserver comme repli.

## 8. Stratégie de tests et de vérification

- **Tests QUnit existants**, sans en ajouter : `formation/tests/ci-chrome.bat` (Windows, exécuté avec succès le 2026-12-01). Attendu : code retour `0`, `TESTS_REUSSIS`. Référence de CLAUDE.md : 35 assertions, 0 échec.
- **Captures sans Node.js** : le driver `run-hexgl` est écrit en Node (`driver.mjs`), donc il n'est pas utilisé. Les captures se font avec Chrome en ligne de commande : `chrome --headless=new --window-size=1280,720 --screenshot=<chemin> http://localhost:8000/`. Une seconde capture en `390,844` vérifie le mobile.
- **Lancement** : `python -m http.server 8000` depuis `HexGL/` (Python 3, vérifié par l'architecture §8). `php -S localhost:8000` est une alternative.
- **Contrôles manuels** après chaque étape : menu, cycle des 4 options, bouton Démarrer, aide, chargement, compte à rebours jusqu'à « Go » (environ 7 s), course, fin.
- **Non-régression** : comparaison visuelle avec `formation/tests/captures/02-jeu-en-cours.png` (pas de comparaison automatique) et `git diff --stat` pour vérifier qu'aucun fichier de jeu n'a changé.
- **Pas de nouveau framework de test**, et pas de test QUnit du branding (CLAUDE.md : les tests ne figent ni le logo ni les couleurs).

## 9. Plan d'implémentation en 3 étapes

**Étape 1 — Structure et configuration (aucun changement visuel voulu)**
- Créer `branding.js` avec `BRANDING` et la fonction d'application.
- Ajouter `#brand-logo` et `#brand-welcome` dans `#step-1`, et le `<script>` dans `index.html`.
- Copier le logo dans `css/acme-logo.png`.
- Vérifications : QUnit (code 0), menu fonctionnel (4 options et Démarrer), pas d'erreur JavaScript dans la console, parcours jusqu'à la course.

**Étape 2 — Charte visuelle**
- Contrôler `bg.jpg` : s'il est sombre, il est conservé ; sinon, `--brand-bg` le remplace.
- `css/multi.css` : variables, plaque blanche pour le logo, bouton en dégradé violet/bleu, survol en accent, suppression des couleurs d'origine.
- Vérifications : captures 1280×720 et 390×844 sans recouvrement, contrôle visuel des couleurs (aucun orange ni bleu `#4190bb`), plaque et marge autour du logo.

**Étape 3 — Non-régression et finition**
- Vérifier le cas sans WebGL (message et lien conservés, style cohérent), le cas du logo cassé (renommage temporaire du fichier, texte alternatif visible, puis restauration), la partie complète jusqu'à la fin de course.
- Comparer la course à la référence et vérifier `git diff --stat` (aucun fichier `bkcore*` ni `launch.js`).
- Relancer QUnit (code 0).
- Pas de commit : il sera fait après la validation finale.
