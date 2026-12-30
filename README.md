# Révisions

Outil de révision hors ligne (PWA) : fond du cours en répétition espacée (FSRS), exercices de méthode (squelettes de cas pratique, conditions complètes, plans express), examens blancs minutés, QCM blancs, programme du jour recalculé selon les dates d'examen.

- Deux comptes, Platini et Bixente : chacun a son contenu chiffré (`data.enc`, `bixente.enc`), son code, sa progression et sa synchro. Tout reste sur l'appareil.
- Ajouter un cours : un pack JSON au format décrit dans `FORMAT_PACK.md`, vérifiable avant l'import par `node tools/check-pack.js mon-pack.json`.
- Journées types (`journee.js` pour la logique, `journee-ui.js` pour l'affichage) : séquences d'exercices courts de méthode (dissertation, plans et problématiques à la chaîne sans limite, cas pratique, précolle), corrigées une question à la fois, avec un profil d'erreurs qui oriente les exercices suivants. Les révisions changent de priorité à l'approche de l'examen : à J-3 et J-2, peu de cours et beaucoup de méthode ; à J-1 et le jour même, seulement la forme de l'épreuve. Réglage « Approche des examens » pour revenir à l'ancien programme.

## Ce que fait l'appli

- **Objectif de questions par jour** (« Régler » sur l'accueil, ou Réglages) : il ne limite rien. Avec les exercices de méthode prévus ce jour-là, il valide la journée ; un examen blanc la valide à lui seul. Sans objectif choisi : 10 minutes de travail.
- **QCM blanc** (matières dont l'examen est un QCM) : sur la matière, 40 questions en 42 min ou 86 en 1 h 30, tirées au hasard ; sur un chapitre (par exemple un QCM blanc préparé en pack), toutes ses questions, 86 au plus, au même rythme. Pas de correction avant la fin, 1 point par bonne réponse et 0 sinon ; chrono à l'heure réelle. La note compte comme un examen blanc ; elle valide la journée à partir de 40 questions.
- **Épreuves communes** (`GROUPS` dans `app.js`) : UE3 (droit du travail, procédure civile) et UE4 (droit des assurances, histoire du droit des contrats). Une seule date pour les deux matières ; examens blancs communs de 2 h quand les deux matières en ont. L'histoire du droit des contrats existe même avant l'import de son pack (`STUBS`).
- **Signaler une erreur** : après chaque correction, et dans le bilan du QCM blanc. La liste (Réglages) se copie pour Claude, qui propose la correction du pack.
- **Blocs** (Réglages, activés par défaut) : une matière à la fois, pendant 1 h à 2 h 30. Lancer soi-même un round d'une autre matière y déplace le bloc ; le bouton de fin de round continue la matière qu'on vient de choisir.
- **Répartition entre les matières** (`E.blocRank`) : d'abord un examen à J-2 ou moins, puis une matière pas travaillée depuis 5 jours, puis les autres selon leur poids dans la moyenne, ce qui n'est pas encore sûr le jour de l'examen, les jours restants et le temps déjà donné. L'objectif du jour ne compte que les blocs qui tiennent dans la journée.
- **Numéros d'articles** (`articles.js`) : réglés matière par matière (Réglages, ou page de la matière). Au départ, pour Platini, ils comptent en procédure civile et en DLF (`articles` dans `COMPTES`) ; chez Bixente, aucune règle. En DLF, l'examen est un QCM dont des questions partent d'un article : elles restent telles quelles, sans fiches.
  - Là où ils ne comptent pas : une question qui ne demande qu'un numéro est mise de côté, les mots-clés faits d'un numéro ne sont plus exigés, les numéros entre parenthèses disparaissent des titres, des questions et des noyaux. Le numéro reste en petit, comme source, sous la correction. Rien n'est effacé : l'export rend le contenu d'origine, et la progression est gardée.
  - Code autorisé à l'examen (`code` dans `COMPTES`, procédure civile au départ ; bouton sur la page de la matière) : pas de récitation. La règle s'affiche, un chrono court par question, on cherche dans son code papier et on tape le numéro (acquis en moins de 60 s) ; la correction dit dans quel livre et quel titre il se trouve (`cpc.js`, plan officiel du Code de procédure civile, Légifrance, 30 déc. 2026).
  - Là où ils comptent sans code : l'appli tire de la « source » de chaque notion une fiche par article. On voit la règle, on trouve l'article ; d'abord au choix, ensuite de mémoire. Le programme en donne 8 par jour au plus, une fois la règle déjà vue ; le champ « règle » des cas pratiques attend le numéro.
- **Matière finie** (page de la matière) : plus de bloc, d'objectif ni de notion nouvelle ; elle reste ouverte à la main.
- **Arène** (compte de Bixente) : rang fondé sur la maîtrise prévue (GOAT = 80 % dans chaque matière), quêtes du jour, tenues de la mascotte, vidéos, podcasts et quatre jeux originaux. Une réponse donnée en jeu compte dans la mémorisation comme dans un round. Aucune mise ni argent.
  - BÉTON : chaque pièce se gagne avec une bonne réponse ; une erreur livre un bloc fissuré, à réparer plus tard en répondant juste.
  - CAPRA : sauter sur la dalle qui porte la bonne réponse ; à chaque refuge, mettre sa cagnotte à l'abri ou la laisser en jeu.
  - LE VIDEUR : trier les cartes des séries « classement » contre la montre.
  - LA TOUR : construire une définition étage par étage ; un bloc mal aligné est coupé.
- **Contrôle de définitions** (matières dont le pack contient des définitions) : prévu à la fin de la matière. Quand tout a été vu, ou à 3 jours de l'examen, il devient la prochaine étape du programme (`E.defDu`). 20 définitions à écrire en 25 minutes, sans correction avant la fin ; note sur 20 d'après les idées clés, que l'élève peut corriger s'il avait l'idée avec d'autres mots. Il faut 14 ; sinon, il revient le lendemain.
  - Entraînement en trois marches, cinq définitions à la fois : les reconstruire avec des morceaux et des intrus, les compléter, les écrire de mémoire.
- **Atelier de calcul** (type `calcul`) : les chiffres changent à chaque fois ; une erreur classique est reconnue et expliquée, avec un deuxième essai ; calculatrice intégrée. Les calculs comptent comme un exercice de méthode avant une épreuve de questions de cours.
- **Examens blancs** : le chrono suit l'heure réelle, écran verrouillé compris.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `app.css` | Page unique et styles (thème clair et sombre ; barre latérale sur PC, barre du bas sur téléphone). |
| `engine.js` | Moteur sans interface : correction par mots-clés, FSRS, contrôle des packs, programme du jour, journée validée et série, estimation de note, fusion des progressions. Le même fichier sert au navigateur et à Node (tests, outil). |
| `journee.js`, `journee-ui.js` | Journées types : logique et affichage. |
| `app.js` | Interface : comptes (`COMPTES`), écrans, rounds, QCM et examens blancs, synchronisation, import et export. |
| `cpc.js` | Plan du Code de procédure civile (livres, titres, chapitres), texte officiel. |
| `articles.js` | Numéros d'articles : les reconnaître, les retirer ou les faire travailler, selon la matière. La première partie, sans interface, sert aussi dans Node. |
| `defs.js`, `calcul.js` | Contrôle de définitions et ses trois marches ; atelier de calcul. |
| `arene.js`, `jeux.js`, `bix.js`, `arene.css` | Arène : écran et lecteur ; les quatre jeux ; la mascotte (dessin vectoriel) ; thème noir et rose et styles. |
| `polices/` | Police des titres de l'arène (Unbounded, licence OFL jointe). |
| `sw.js` | Service worker : tout est mis en cache au premier lancement, puis l'appli marche sans réseau. |
| `data.enc`, `bixente.enc` | Contenu de chaque compte, chiffré : AES-GCM, clé tirée du code d'accès par PBKDF2-SHA-256. |
| `bx/` | Vidéos et podcasts de Bixente, chiffrés avec une clé rangée dans `bixente.enc`. |
| `tools/check-pack.js` | Vérifie un pack avec les règles de l'appli. |
| `tools/chiffrer.js` | Chiffre ou relit le contenu d'un compte, chiffre un média. Le code passe par une variable d'environnement, jamais dans le dépôt. |
| `tests/` | Tests du moteur, de l'outil et du site ; parcours complet dans un vrai navigateur dans `tests/e2e/`. |

## Données

- **Progression** : dans le `localStorage` (`rv-progress-v2`) : cartes FSRS, journées par appareil, exercices, examens blancs, notes, questions signalées.
  - Chaque compte a ses clés : celles d'origine pour Platini, suffixées `@bixente` pour Bixente (progression, code, cours importés, sauvegardes, jeton). Les fichiers de synchro sont séparés aussi.
  - Deux progressions se fusionnent par union : rien ne se perd d'un appareil à l'autre.
  - Seule exception, la remise à zéro : `epoch` en garde la date, et la fusion écarte tout ce qui la précède. Un import volontaire (fichier, code, sauvegarde) passe outre : c'est le moyen d'annuler une remise à zéro.
- **Contenu déchiffré, packs importés et sources** : dans IndexedDB (`revisions`).
- **Résumé** (`E.summary`, champ `vue` de la progression synchronisée) : écrit à chaque synchro pour le widget de l'iPhone et le brief du matin du cockpit. Il contient les chiffres affichés par l'appli (maîtrise prévue le jour de l'examen, avec 7 décimales, questions vues et solides, note estimée, objectif, série, programme des jours suivants), aucun texte de cours. Un champ renommé ou retiré casse ces deux lecteurs : augmenter `v` dans ce cas.
- **Synchronisation iPhone et PC** : par un gist secret GitHub, avec un jeton saisi dans Réglages et gardé sur l'appareil. Le gist contient la progression et les cours importés ; ces derniers sont chiffrés avec le code d'accès (même méthode que `data.enc`). Un fichier de cours encore en clair (ancienne version) est relu, puis réécrit chiffré.

## Tests

Rien à installer pour les tests du moteur : il faut Node 18 ou plus.

```sh
npm test                                  # moteur, outil de vérification, cohérence du site publié
node tools/check-pack.js mon-pack.json    # vérifier un pack (--strict : échoue aussi sur un avertissement)
node tests/e2e/smoke.js                   # parcours complet dans Chromium (Playwright requis, il n'est pas une dépendance du dépôt)
node tests/e2e/smoke.js platini           # une moitié du parcours ; l'autre : bixente. Les deux peuvent tourner en même temps
```

Le parcours dans le navigateur construit un site de test avec un contenu fictif chiffré par le code « test », et un faux GitHub pour la synchro. Il ne touche ni au vrai `data.enc`, ni à une progression réelle, ni à GitHub. Il vérifie notamment : le déverrouillage, un round, l'objectif de questions et la journée validée, le QCM blanc et son chrono (matière et chapitre), le signalement, l'épreuve commune et l'examen d'histoire, l'examen blanc écran verrouillé, un pack piégé, le chiffrement des cours dans la synchro entre deux appareils, la remise à zéro qui tient malgré la synchro, la barre latérale sur PC, la répartition entre les matières, les matières finies, la séparation des deux comptes, les trois jeux et le lecteur de podcasts.

Les deux suites tournent sur GitHub Actions à chaque push (`.github/workflows/tests.yml`).

## Mettre à jour le contenu d'un compte

1. Relire le contenu : `RV_CODE=… node tools/chiffrer.js --lire bixente.enc contenu.json` (hors du dépôt).
2. Modifier `contenu.json` (`packs`, `media.items`) et vérifier le pack avec `tools/check-pack.js`. Garder les `id` : la progression en dépend.
3. Rechiffrer : `RV_CODE=… node tools/chiffrer.js contenu.json bixente.enc`. Un nouveau média se chiffre avec `--media` et prend un nouveau nom dans `bx/`.

## Publier une version

1. Lancer `npm test` et `node tests/e2e/smoke.js`.
2. Changer `VERSION` dans `app.js` et `V` dans `sw.js`. Sans nouveau `V`, les appareils gardent l'ancienne version en cache.
3. Ajouter à `FILES`, dans `sw.js`, tout nouveau fichier chargé par la page. Un test le vérifie.
4. Publier sur `main` : GitHub Pages met en ligne. L'appli se met à jour à l'ouverture suivante, sauf en pleine séance.
