# Spécification — Personnalisation événementielle HexGL (ACME)

- **Identifiant** : 001-company-event-acme
- **Statut** : brouillon, à valider
- **Sources de vérité** :
  - `formation/tickets/company-event.md` (besoin)
  - `formation/identite/charte_graphique_acme.pdf` (charte v1.0, 09/2026 — contraintes d'identité)
  - `formation/identite/logo.png` (logo, 2172 × 724 px, fond transparent)
  - `docs/architecture.md` (état du code, commit `8731dce`)

---

## 1. Contexte et objectif

ACME organise un événement d'entreprise et souhaite utiliser HexGL comme jeu de course d'animation. Le premier écran que voient les participants doit être reconnaissable comme un écran ACME.

L'objectif est une **personnalisation de l'écran d'accueil** uniquement : logo, couleurs, nom de l'entreprise et message d'accueil conformes à la charte. Le jeu lui-même ne change pas.

## 2. Exigences fonctionnelles

| ID | Exigence |
|---|---|
| EF-1 | L'écran d'accueil (étape 1 du menu) affiche le **logo ACME** fourni, entier et sans déformation. |
| EF-2 | Le visuel du titre HexGL d'origine est **remplacé** par le logo ACME. Aucun logo HexGL ne reste visible sur l'écran d'accueil. |
| EF-3 | Le **nom de l'entreprise** « ACME » est visible sur l'écran d'accueil (dans le logo et dans le message). |
| EF-4 | Le **message d'accueil** affiché est : « Bienvenue au ACME Racing Challenge » (référence charte, §3). |
| EF-5 | Les **couleurs de la charte** remplacent les couleurs d'origine de l'écran d'accueil (fond, texte, boutons, états de survol). |
| EF-6 | Le bouton de démarrage porte le libellé « Démarrer la course » (affiché en majuscules, référence charte §3) et utilise l'accent de marque. |
| EF-7 | Les options du menu (Contrôles, Qualité, HUD) et l'entrée Crédits restent fonctionnelles. Seul leur style change. |
| EF-8 | Si WebGL est absent, le message et le lien d'aide sont conservés, dans le style de la charte. |

## 3. Comportements attendus

- **Parcours inchangé** : écran d'accueil → aide → chargement → course → fin → rechargement de la page. Seul l'écran d'accueil est personnalisé.
- **Options inchangées** : chaque option se cycle au clic, avec les mêmes valeurs et les mêmes valeurs par défaut qu'avant (clavier sur ordinateur, tactile sur mobile).
- **Paramètres d'URL inchangés** : les paramètres existants (contrôles, qualité, HUD, godmode) continuent de fonctionner.
- **Animations** : le léger mouvement de flottement existant de l'écran d'accueil est conservé. Aucune nouvelle animation n'est ajoutée.
- **Présentation du logo** : le logo est posé sur une **plaque blanche** arrondie avec une marge autour. Le logo a un fond transparent et son wordmark est bleu nuit : sans plaque, il serait illisible sur le fond sombre. C'est aussi la mise en page de l'intention visuelle de la charte (§3).

## 4. Contraintes

### 4.1 Identité visuelle (charte v1.0)

- **Fond principal** : noir profond `#08090D`, dominant. Un gris moyen n'est pas utilisé comme fond dominant.
- **Accents** : violet `#7628FF` (accent marque), bleu électrique `#315BFF` (accent digital), cyan `#00C4E8` (accent secondaire).
- **Texte** : blanc `#FFFFFF`. Gris clair `#E6E8EE` pour les surfaces secondaires.
- **Dégradé événementiel** : de `#7628FF` vers `#315BFF`.
- **Couleurs à retirer de l'écran d'accueil** : orange `#f66439` et bleu `#4190bb` d'origine.
- **Logo** :
  - fichier fourni, sans déformation (proportions 2172 × 724 respectées) ;
  - pas de recoloration, pas d'ombre, pas de contour ;
  - une zone de respiration autour du logo.
- **Typographie** : la police existante (BebasNeue, déjà embarquée) est conservée. La charte précise qu'en intégration legacy on garde la typographie existante si elle reste lisible. Aucune nouvelle police n'est ajoutée.
- **Effets** : sobres et maintenables. Pas d'effets graphiques complexes.

### 4.2 Gameplay et technique

- **Gameplay inchangé** : contrôles, physique, HUD en course, piste, compte à rebours, temps et fin de course ne changent pas (ticket : « Le gameplay doit rester inchangé »).
- **Pas de build, pas de dépendance npm** : le projet reste un site statique (architecture §1 et §5). La personnalisation ne doit pas en introduire.
- **Servi en HTTP** : comme avant, le jeu n'est pas prévu pour `file://` (architecture §5).
- **Suite de tests** : la suite QUnit reste verte (35 assertions, 0 échec, selon `CLAUDE.md`). Les tests ne figent ni le logo ni les couleurs.
- **Crédits et licence** : les crédits BKcore et la mention de licence des ressources (CC BY-NC 3.0) restent présents et inchangés.

## 5. Décisions de conception déjà imposées

| ID | Décision | Source |
|---|---|---|
| D-1 | Périmètre : **écran d'accueil uniquement** (étape 1). Les étapes aide, chargement, course, fin et les crédits ne sont pas personnalisées. | Ticket |
| D-2 | Le logo est posé sur une **plaque blanche**, sans modifier le logo. | Charte §1 (fond sombre, logo transparent), charte §3 (intention visuelle) |
| D-3 | Message d'accueil : « Bienvenue au ACME Racing Challenge ». | Charte §3 |
| D-4 | Palette : celle de la charte, sans couleur hors palette. | Charte §2 |
| D-5 | Typographie existante conservée, sans webfont ajoutée. | Charte §2 |
| D-6 | Le logo utilisé est `formation/identite/logo.png`. La charte cite `training/acme-logo.png` pour le même logo officiel de l'exercice. **À confirmer** que les deux fichiers sont identiques. | Charte §3 |
| D-7 | Le branding est **fixe**, non paramétrable (pas de bascule ni d'option pour revenir au thème HexGL). *Décision de cadrage, à confirmer.* | Hypothèse de cadrage |
| D-8 | Libellé du bouton : « Démarrer la course » (charte) au lieu de « Start ». *À confirmer.* | Charte §3 |
| D-9 | Le titre de l'onglet, les métadonnées de partage (`og:*`), le favicon et les icônes restent ceux de HexGL. *Décision de cadrage, à confirmer.* | Hypothèse de cadrage |

## 6. Cas limites et gestion des erreurs

| Cas | Comportement attendu |
|---|---|
| Fichier logo introuvable ou non chargé | Le texte « ACME Racing Challenge » reste visible à la place du logo (texte alternatif). L'écran reste utilisable et le bouton Démarrer fonctionne. |
| Chargement lent des images d'accueil | L'écran d'accueil ne doit pas attendre les images pour être utilisable. Le bouton reste cliquable. |
| WebGL absent | Le message de non-prise en charge et le lien d'aide restent présents, dans le style de la charte. |
| Mobile en portrait (contrôle tactile par défaut) | Logo, message, bouton et options restent visibles sans défilement horizontal, et le bouton reste accessible au toucher. |
| Grand écran ou ratio inhabituel | Le logo ne se déforme pas et reste entièrement visible. |
| Message long sur petit écran | « Bienvenue au ACME Racing Challenge » peut passer à la ligne, sans chevauchement avec le logo ni le bouton. |
| Contraste | Le texte blanc sur fond `#08090D` et sur violet `#7628FF` (environ 6:1) est lisible. |
| Paramètres d'URL inattendus | Comportement inchangé par rapport à la version d'origine. |

## 7. Hors périmètre

- Étapes 2 à 5 (aide, chargement, course, fin) et leur contenu, notamment l'image d'aide `css/help-*.png`.
- HUD, gameplay, physique, piste, véhicule, classement, replay.
- Crédits BKcore (contenu et mise en forme), licence, titre HTML, métadonnées `og:*`, favicon, icônes.
- Correction des anomalies déjà recensées dans `docs/architecture.md` §8 (bugs, journaux de débogage, `cache.appcache`, etc.).
- Personnalisation paramétrable par URL ou par fichier de configuration.
- Multi-langue, nouvelle police, nouvelles animations, vidéo.
- Tests automatisés visuels. Les captures restent contrôlées à l'œil.

## 8. Critères d'acceptation

| ID | Critère | Méthode de validation |
|---|---|---|
| CA-1 | Le logo ACME est visible en entier, sans déformation, sur une plaque blanche avec une marge. | Capture d'écran et contrôle visuel |
| CA-2 | Le message « Bienvenue au ACME Racing Challenge » est affiché sur l'écran d'accueil. | Capture d'écran |
| CA-3 | Aucun logo HexGL n'est visible sur l'écran d'accueil. | Capture d'écran |
| CA-4 | Le fond est sombre et dominant. Les accents sont violet, bleu et cyan. Ni le orange `#f66439` ni le bleu `#4190bb` d'origine n'apparaissent. | Contrôle visuel et inspection des couleurs |
| CA-5 | Les options Contrôles, Qualité et HUD cyclent comme avant, avec les mêmes valeurs et défauts. | Test manuel |
| CA-6 | Le parcours va de l'accueil jusqu'à la course. Le compte à rebours affiche 3, 2, 1, « Go » et environ 7 s s'écoulent comme avant. | Test manuel (driver `run-hexgl`) |
| CA-7 | Le gameplay est inchangé : mêmes contrôles, même HUD, même fin de course. | Comparaison avant/après en course |
| CA-8 | La suite QUnit ne présente aucun échec (35 assertions). | `ci-chrome.bat` (code retour 0) |
| CA-9 | Écran d'accueil correct en 1280 × 720 et en 390 × 844 (portrait), sans chevauchement. | Captures aux deux tailles |
| CA-10 | Sans WebGL, le message et le lien d'aide restent présents, dans le style de la charte. | Test manuel (WebGL désactivé) |
| CA-11 | Si le logo ne charge pas, le texte « ACME Racing Challenge » le remplace. | Test manuel (chemin du logo cassé) |
| CA-12 | Crédits, licence et chemins des assets du jeu restent intacts. | Revue des fichiers modifiés |
