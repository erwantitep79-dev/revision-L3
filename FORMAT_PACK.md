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

## Les six types d'items

Champs communs : `id` (unique dans tous les packs : préfixe par la matière, ex. `sur.n001`), `type`, `matiere`, `chapitre` (facultatif), `source` (texte, article ou arrêt, facultatif mais recommandé).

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

## Règles de qualité (à respecter par Claude)

1. Rien d'inventé : tout vient du cours fourni ou des textes officiels ; chaque article et chaque arrêt est vérifié sur Légifrance ou Judilibre, et ce qui n'a pas pu l'être est signalé.
2. Toujours la règle **et** son exception ou sa limite.
3. QCM sans indice de surface : longueurs équilibrées, pas de mot absolu propre aux leurres.
4. Langage simple, sans métaphore.
5. Un fichier JSON valide, sans commentaire ; l'appli vérifie le pack avant l'import et affiche les erreurs.
