# Révisions

Outil de révision hors ligne (PWA) : fond du cours en répétition espacée (FSRS), exercices de méthode (squelettes de cas pratique, conditions complètes, plans express), examens blancs minutés, programme du jour recalculé selon les dates d'examen.

- Contenu intégré chiffré (`data.enc`) ; progression, cours importés et sources restent sur l'appareil.
- Ajouter un cours : un pack JSON au format décrit dans `FORMAT_PACK.md`, vérifié avant l'import par `node tools/check-pack.js mon-pack.json`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `app.css` | Page unique et styles (thème clair et sombre). |
| `engine.js` | Moteur sans interface : correction par mots-clés, FSRS, contrôle des packs, programme du jour, estimation de note, fusion des progressions. Le même fichier sert au navigateur et à Node (tests, outil). |
| `app.js` | Interface : écrans, rounds, examens blancs, synchronisation, import et export. |
| `sw.js` | Service worker : tout est mis en cache au premier lancement, puis l'appli marche sans réseau. |
| `data.enc` | Contenu intégré chiffré : AES-GCM, clé tirée du code d'accès par PBKDF2-SHA-256. |
| `rappels-*.ics` | Rappels d'agenda, un fichier par plage horaire. |
| `tools/check-pack.js` | Vérifie un pack avec les règles de l'appli. |
| `tests/` | Tests du moteur, de l'outil et du site ; parcours dans un vrai navigateur dans `tests/e2e/`. |

## Données

- **Progression** : dans le `localStorage` (`rv-progress-v2`). Elle contient les cartes FSRS, les journées par appareil, les exercices, les examens blancs et les notes.
  - Deux progressions se fusionnent par union : rien ne se perd, d'un appareil ou d'un onglet à l'autre.
  - Seule exception, la remise à zéro : `epoch` en garde la date, et la fusion écarte tout ce qui la précède.
- **Contenu déchiffré, packs importés et sources** : dans IndexedDB (`revisions`).
- **Synchronisation iPhone et PC** : par un gist secret GitHub, avec un jeton saisi dans Réglages et gardé sur l'appareil.

## Tests

Rien à installer : il faut Node 18 ou plus.

```sh
npm test                                  # moteur, outil de vérification, cohérence du site publié
node tools/check-pack.js mon-pack.json    # vérifier un pack (--strict : échoue aussi sur un avertissement)
node tests/e2e/smoke.js                   # parcours complet dans Chromium (Playwright requis, il n'est pas une dépendance du dépôt)
```

Le parcours dans le navigateur :
- construit un site de test, avec un contenu fictif chiffré par le code « test » ;
- ne touche ni au vrai `data.enc`, ni à une progression réelle ;
- vérifie le déverrouillage, un round complet, les écrans sans « NaN », le chrono d'examen blanc écran verrouillé, l'import d'un pack piégé, la fusion entre deux onglets et la remise à zéro.

`npm test` tourne sur GitHub Actions à chaque push (`.github/workflows/tests.yml`).

## Publier une version

1. Lancer `npm test`. Si l'interface a changé, lancer aussi `node tests/e2e/smoke.js`.
2. Changer `VERSION` dans `app.js` et `V` dans `sw.js`. Sans nouveau `V`, les appareils gardent l'ancienne version en cache.
3. Ajouter à `FILES`, dans `sw.js`, tout nouveau fichier chargé par la page. Un test le vérifie.
4. Fusionner sur `main` : GitHub Pages publie. L'appli se met à jour à l'ouverture suivante, sauf en pleine séance.
