# Révisions

Outil de révision hors ligne (PWA) : fond du cours en répétition espacée (FSRS), exercices de méthode (squelettes de cas pratique, conditions complètes, plans express), examens blancs minutés, QCM blancs, programme du jour recalculé selon les dates d'examen.

- Contenu intégré chiffré (`data.enc`) ; progression, cours importés et sources restent sur l'appareil.
- Ajouter un cours : un pack JSON au format décrit dans `FORMAT_PACK.md`, vérifiable avant l'import par `node tools/check-pack.js mon-pack.json`.
- Journées types (`journee.js` pour la logique, `journee-ui.js` pour l'affichage) : séquences d'exercices courts de méthode (dissertation, plans et problématiques à la chaîne sans limite, cas pratique, précolle), corrigées une question à la fois, avec un profil d'erreurs qui oriente les exercices suivants. Les révisions changent de priorité à l'approche de l'examen : à J-3 et J-2, peu de cours et beaucoup de méthode ; à J-1 et le jour même, seulement la forme de l'épreuve. Réglage « Approche des examens » pour revenir à l'ancien programme.

## Ce que fait l'appli

- **Objectif de questions par jour** (« Régler » sur l'accueil, ou Réglages) : il ne limite rien. Avec les exercices de méthode prévus ce jour-là, il valide la journée ; un examen blanc la valide à lui seul. Sans objectif choisi : 10 minutes de travail.
- **QCM blanc** (matières dont l'examen est un QCM) : sur la matière, 40 questions en 42 min ou 86 en 1 h 30, tirées au hasard ; sur un chapitre (par exemple un QCM blanc préparé en pack), toutes ses questions, 86 au plus, au même rythme. Pas de correction avant la fin, 1 point par bonne réponse et 0 sinon ; chrono à l'heure réelle. La note compte comme un examen blanc ; elle valide la journée à partir de 40 questions.
- **Épreuves communes** (`GROUPS` dans `app.js`) : UE3 (droit du travail, procédure civile) et UE4 (droit des assurances, histoire du droit des contrats). Une seule date pour les deux matières ; examens blancs communs de 2 h quand les deux matières en ont. L'histoire du droit des contrats existe même avant l'import de son pack (`STUBS`).
- **Signaler une erreur** : après chaque correction, et dans le bilan du QCM blanc. La liste (Réglages) se copie pour Claude, qui propose la correction du pack.
- **Blocs** (Réglages, activés par défaut) : une matière à la fois pendant 2 h, examen le plus proche d'abord. Lancer soi-même un round d'une autre matière y déplace le bloc ; le bouton de fin de round continue la matière qu'on vient de choisir.
- **Examens blancs** : le chrono suit l'heure réelle, écran verrouillé compris.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `app.css` | Page unique et styles (thème clair et sombre ; barre latérale sur PC, barre du bas sur téléphone). |
| `engine.js` | Moteur sans interface : correction par mots-clés, FSRS, contrôle des packs, programme du jour, journée validée et série, estimation de note, fusion des progressions. Le même fichier sert au navigateur et à Node (tests, outil). |
| `journee.js`, `journee-ui.js` | Journées types : logique et affichage. |
| `app.js` | Interface : écrans, rounds, QCM et examens blancs, synchronisation, import et export. |
| `sw.js` | Service worker : tout est mis en cache au premier lancement, puis l'appli marche sans réseau. |
| `data.enc` | Contenu intégré chiffré : AES-GCM, clé tirée du code d'accès par PBKDF2-SHA-256. |
| `tools/check-pack.js` | Vérifie un pack avec les règles de l'appli. |
| `tests/` | Tests du moteur, de l'outil et du site ; parcours complet dans un vrai navigateur dans `tests/e2e/`. |

## Données

- **Progression** : dans le `localStorage` (`rv-progress-v2`) : cartes FSRS, journées par appareil, exercices, examens blancs, notes, questions signalées.
  - Deux progressions se fusionnent par union : rien ne se perd d'un appareil à l'autre.
  - Seule exception, la remise à zéro : `epoch` en garde la date, et la fusion écarte tout ce qui la précède. Un import volontaire (fichier, code, sauvegarde) passe outre : c'est le moyen d'annuler une remise à zéro.
- **Contenu déchiffré, packs importés et sources** : dans IndexedDB (`revisions`).
- **Résumé** (`E.summary`, champ `vue` de la progression synchronisée) : écrit à chaque synchro pour le widget de l'iPhone et le brief du matin du cockpit. Il contient les chiffres affichés par l'appli (maîtrise prévue le jour de l'examen, questions vues et solides, note estimée, objectif, série, programme des jours suivants), aucun texte de cours. Un champ renommé ou retiré casse ces deux lecteurs : augmenter `v` dans ce cas.
- **Synchronisation iPhone et PC** : par un gist secret GitHub, avec un jeton saisi dans Réglages et gardé sur l'appareil. Le gist contient la progression et les cours importés ; ces derniers sont chiffrés avec le code d'accès (même méthode que `data.enc`). Un fichier de cours encore en clair (ancienne version) est relu, puis réécrit chiffré.

## Tests

Rien à installer pour les tests du moteur : il faut Node 18 ou plus.

```sh
npm test                                  # moteur, outil de vérification, cohérence du site publié
node tools/check-pack.js mon-pack.json    # vérifier un pack (--strict : échoue aussi sur un avertissement)
node tests/e2e/smoke.js                   # parcours complet dans Chromium (Playwright requis, il n'est pas une dépendance du dépôt)
```

Le parcours dans le navigateur construit un site de test avec un contenu fictif chiffré par le code « test », et un faux GitHub pour la synchro. Il ne touche ni au vrai `data.enc`, ni à une progression réelle, ni à GitHub. Il vérifie notamment : le déverrouillage, un round, l'objectif de questions et la journée validée, le QCM blanc et son chrono (matière et chapitre), le signalement, l'épreuve commune et l'examen d'histoire, l'examen blanc écran verrouillé, un pack piégé, le chiffrement des cours dans la synchro entre deux appareils, la remise à zéro qui tient malgré la synchro, la barre latérale sur PC.

Les deux suites tournent sur GitHub Actions à chaque push (`.github/workflows/tests.yml`).

## Publier une version

1. Lancer `npm test` et `node tests/e2e/smoke.js`.
2. Changer `VERSION` dans `app.js` et `V` dans `sw.js`. Sans nouveau `V`, les appareils gardent l'ancienne version en cache.
3. Ajouter à `FILES`, dans `sw.js`, tout nouveau fichier chargé par la page. Un test le vérifie.
4. Publier sur `main` : GitHub Pages met en ligne. L'appli se met à jour à l'ouverture suivante, sauf en pleine séance.
