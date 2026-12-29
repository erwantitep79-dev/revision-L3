# Format des packs de l'outil « Révisions » (revision-pack-1)

Un pack est **un seul fichier JSON** qui ajoute ou met à jour des matières, des chapitres et des questions.
On l'importe dans l'appli : Matières, puis « Ajouter un cours », puis « Importer un pack ».
Les questions sont reliées à la progression par leur `id` : réimporter un pack corrigé, avec les mêmes `id`, **garde la progression**.

## Structure

```json
{
  "format": "revision-pack-1",
  "id": "droit-suretes-s2",
  "titre": "Droit des sûretés · S2",
  "version": 1,
  "matieres": [
    {
      "id": "sur",
      "nom": "Droit des sûretés",
      "court": "Sûretés",
      "chapitres": [
        { "id": "sur1", "code": "L1", "titre": "Le cautionnement", "noyau": "<ul><li>…</li></ul>", "pieges": "<ul><li>…</li></ul>" }
      ],
      "examen": { "date": "2027-05-12", "format": "cas", "duree": 180, "label": "Examen · cas pratique 3 h" }
    }
  ],
  "items": [ … ]
}
```

- `id` du pack : unique, en minuscules, sans espace. Les `id` des contenus intégrés (`l3-majeures`, `l3-mineures`, `mode-colle-majeures`, `l3-mineures-blancs`) sont réservés.
- `matieres[].id` : court et stable. Les items s'y rattachent par `"matiere"`.
- `chapitres[].id` : unique dans la matière. `noyau`, `pieges` : HTML simple (listes, gras, tableaux), facultatifs. Le noyau s'affiche au premier contact avec le chapitre.
- `examen.format` : `cas`, `dissertation`, `commentaire`, `qcm`, `oral` ou `cours` (questions de cours). Il décide des exercices de production proposés chaque jour.

## Les huit types d'items

Champs communs : `id` (unique dans tous les packs : préfixe par la matière, ex. `sur.n001`), `type`, `matiere`, `chapitre` (facultatif), `source` (texte, article ou arrêt, facultatif mais recommandé). C'est la seule place d'un numéro d'article dans une matière où les numéros ne comptent pas ; là où ils comptent, c'est elle qui crée les fiches « Quel article ? » : une source précise par notion (« Art. 12 CPC »), sans donner le numéro dans la question.

### 1. `notion` (mémoire : QCM, vrai/faux, mot exact, réponse écrite)

```json
{
  "id": "sur.n001", "type": "notion", "matiere": "sur", "chapitre": "sur1",
  "titre": "Caractère accessoire du cautionnement",
  "question": "La caution peut-elle opposer au créancier la nullité de l'obligation principale ?",
  "reponse": "Oui, elle peut opposer les exceptions inhérentes à la dette",
  "leurres": ["Non, l'engagement de la caution est autonome", "Oui, mais seulement si elle est solidaire", "Non, sauf clause contraire du contrat"],
  "explication": "Phrase d'explication avec la référence exacte.",
  "vf": { "enonce": "Énoncé à juger vrai ou faux.", "vrai": false },
  "trou": { "phrase": "La caution peut opposer les exceptions ___ à la dette.", "reponses": ["inhérentes"] },
  "mots_cles": [["exception", "opposer"], ["inherent", "dette"]]
}
```

- `leurres` : **3**, plausibles, **de même longueur** que la bonne réponse ; aucun mot absolu (« toujours », « jamais ») réservé aux leurres. L'appli mélange l'ordre à chaque affichage.
- `vf` et `trou` : facultatifs mais très utiles (formats plus durs quand la notion progresse). La phrase à trou contient `___`.
- `mini` (facultatif) : question courte pour les jeux de l'arène, `{ "q": "Taux normal de l'IS ?", "a": "25 %", "l": ["15 %", "33 %"] }`. Réponses de 25 caractères au plus.
- `mots_cles` : liste de **groupes** ; chaque groupe doit être trouvé dans la réponse écrite ; dans un groupe, les **variantes** sont acceptées. Mettre des débuts de mots sans accents (`"requalif"` accepte « requalifier », « requalification »). Pour une réponse qui commence par oui ou non : `["+", [..], [..]]` (oui attendu) ou `["-", ...]` (non attendu).

### 2. `classement` (défis : ranger une situation dans une catégorie)

```json
{ "id": "sur.d1#0", "type": "classement", "matiere": "sur", "serie": "Sûreté personnelle ou réelle ?", "consigne": "Qualifie la garantie.",
  "categories": ["Sûreté personnelle", "Sûreté réelle"], "enonce": "Une hypothèque sur l'immeuble du débiteur.", "bonne": 1, "explication": "…" }
```

### 3. `conditions` (citer toutes les conditions d'une règle)

```json
{ "id": "sur.c01", "type": "conditions", "matiere": "sur", "chapitre": "sur1",
  "question": "Donne les conditions de …",
  "conditions": [ { "libelle": "Première condition", "mots_cles": [["mot", "variante"]] } ],
  "exception": { "libelle": "L'exception que l'adversaire invoquera", "mots_cles": [["mot"]] },
  "explication": "…", "source": "Art. … C. civ." }
```

`requis` (facultatif) : nombre d'éléments qui suffisent, pour une question du type « présentez deux statuts sur trois ».

### 4. `squelette` (cas pratique sans rédaction : les étapes du raisonnement)

```json
{ "id": "sur.sq01", "type": "squelette", "matiere": "sur", "chapitre": "sur1", "minutes": 5,
  "faits": "Trois à six lignes de faits.", "question": "La question posée.",
  "champs": {
    "forme":      { "attendu": "…", "mots_cles": [["…"]] },
    "date":       { "attendu": "…", "mots_cles": [["…"]] },
    "probleme":   { "attendu": "Le problème de droit, sous forme de question ?", "mots_cles": [["…"]] },
    "regle":      { "attendu": "La règle et son texte.", "mots_cles": [["…"]] },
    "conditions": { "attendu": "Toutes les conditions.", "mots_cles": [["…"], ["…"]] },
    "exception":  { "attendu": "L'exception ou la limite.", "mots_cles": [["…"]] },
    "conclusion": { "attendu": "La solution.", "mots_cles": [["…"]] }
  },
  "explication": "…", "source": "…" }
```

`probleme` et `regle` sont obligatoires ; `forme` et `date` seulement quand ils comptent (forme sociale, régime dans le temps).

### 5. `plan` (plan express de dissertation, 12 minutes)

```json
{ "id": "sur.pl01", "type": "plan", "matiere": "sur", "chapitre": "sur1", "minutes": 12,
  "sujet": "Le cautionnement, sûreté accessoire",
  "reference": { "problematique": "…?", "I": "…", "IA": "…", "IB": "…", "II": "…", "IIA": "…", "IIB": "…" },
  "notions": [ { "libelle": "Notion attendue (texte, arrêt)", "mots_cles": [["…"]] } ],
  "pieges": ["Erreur fréquente…"], "explication": "…" }
```

### 6. `examen` (examen blanc minuté, sujet caché jusqu'au départ)

```json
{ "id": "sur.ex1", "type": "examen", "matiere": "sur", "titre": "Examen blanc n° 1", "format": "cas", "duree": 180,
  "sujet": "Texte du sujet (sauts de ligne conservés).",
  "etapes": [ { "libelle": "Lire et qualifier", "minutes": 20 }, { "libelle": "Rédaction", "minutes": 150 } ],
  "consignes": "Documents autorisés…", "grille": ["Point de contrôle…"], "corrige": "<p>Éléments de corrigé (HTML simple), montrés après l'examen.</p>" }
```

### 7. `definition` (contrôle de définitions, à la fin de la matière)

```json
{ "id": "obj.d.parapluie", "type": "definition", "matiere": "obj", "chapitre": "o1", "terme": "Parapluie",
  "morceaux": ["Objet pliable", "~que l'on tient à la main", "~fait d'une toile tendue", "qui protège de la pluie"],
  "mots_cles": [["objet", "accessoire"], ["pliable", "plie"], ["protege", "abrite"], ["pluie"]], "note": "Contre le soleil, on parle d'ombrelle." }
```

- `morceaux` : la définition découpée en 3 à 6 morceaux, pour l'exercice de reconstruction. Mis bout à bout, ils donnent la définition attendue (sinon, la donner dans `definition`). Un `~` devant un morceau veut dire que son ordre est libre avec ses voisins marqués aussi.
- `mots_cles` : une idée clé par groupe. La note est la part des idées trouvées, au quart de point près. La définition attendue doit les contenir toutes : `check-pack` le vérifie, et l'exercice « compléter » en fait des trous. Le terme recopié ne rapporte rien.
- Deux notions proches doivent se distinguer par leurs idées clés (« forte croissance » et non « croissance ») : `check-pack` signale une définition qui donnerait tous les points à une autre. Une réponse qui décrit une autre notion de la matière est reconnue, et plafonnée à un quart de point.
- Il faut 6 définitions au moins dans une matière pour que le contrôle entre dans le programme. Un contrôle en tire 20.

### 8. `calcul` (exercice dont les chiffres changent à chaque fois)

```json
{ "id": "obj.k.pommes", "type": "calcul", "matiere": "obj", "chapitre": "o1", "titre": "Au marché",
  "variables": { "k": { "min": 12, "max": 40, "pas": 1 }, "p": [2.4, 2.8, 3.2] },
  "calculs": [["x", "10*p"], ["y", "(k-10)*p/2"], ["t", "x+y"]],
  "enonce": "Tu achètes {k} kg de pommes à {p:2} € le kilo. Au-delà de 10 kg, le kilo est à moitié prix.",
  "questions": [ { "question": "Combien paies-tu ?", "reponse": "t", "unite": "€", "corrige": "{x:2} + {y:2} = {t:2} €.",
    "aide": "Compte les 10 premiers kilos à part.", "pieges": [["k*p", "Tu as oublié la remise."], ["k*p/2", "La remise ne porte pas sur les 10 premiers kilos."]] } ],
  "methode": "D'abord les 10 kg à plein tarif, puis le reste à moitié prix." }
```

- Données : `variables` (un intervalle `min`, `max`, `pas`, ou une liste de valeurs) et, si besoin, `cas` (une liste de lignes `{nom: valeur}` dont une seule est tirée, pour des valeurs qui vont ensemble). `garde` : condition que le tirage doit respecter.
- Formules : point décimal, `+ - * / ( )`, comparaisons, `arrondi(x;n)`, `sup(x)`, `inf(x)`, `min`, `max`, `abs`, `si(test;oui;non)`. Aucun code n'est exécuté.
- Textes : `{nom}` affiche une valeur à la française, `{nom:2}` avec deux décimales.
- `pieges` : le résultat de chaque erreur classique, avec le message qui l'explique. `decimales` (2 par défaut), `tolerance` (0,05 € par défaut pour les euros). `tableau` : un barème en HTML simple.

## Règles de qualité (à respecter par Claude)

1. Rien d'inventé : tout vient du cours fourni ou des textes officiels ; chaque article et chaque arrêt est vérifié sur Légifrance ou Judilibre, et ce qui n'a pas pu l'être est signalé.
2. Toujours la règle **et** son exception ou sa limite.
3. QCM sans indice de surface : longueurs équilibrées, pas de mot absolu propre aux leurres.
4. Langage simple, sans métaphore.
5. Un fichier JSON valide, sans commentaire ; l'appli vérifie le pack avant l'import et affiche les erreurs.
