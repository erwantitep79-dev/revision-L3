# Format des packs de l'outil « Révisions » (revision-pack-1)

Un pack est **un seul fichier JSON** qui ajoute ou met à jour des matières, des chapitres et des questions.
On l'importe dans l'appli : Matières, puis « Ajouter un cours », puis « Importer un pack ».
Les questions sont reliées à la progression par leur `id` : réimporter un pack corrigé, avec les mêmes `id`, **garde la progression**.
Réimporter un pack qui porte le même `id` de pack remplace l'ancien.

Avant l'import, un pack se vérifie avec les règles mêmes de l'appli : `node tools/check-pack.js mon-pack.json` (voir « Vérifier un pack », en bas).

## Structure

```json
{
  "format": "revision-pack-1",
  "id": "droit-suretes-s2",
  "titre": "Droit des sûretés · S2",
  "version": 1,
  "auteur": "facultatif",
  "matieres": [
    {
      "id": "sur",
      "nom": "Droit des sûretés",
      "court": "Sûretés",
      "ordre": 1,
      "chapitres": [
        { "id": "sur1", "code": "L1", "titre": "Le cautionnement", "noyau": "<ul><li>…</li></ul>", "pieges": "<ul><li>…</li></ul>", "tableau": "<table>…</table>" }
      ],
      "examen": { "date": "2027-05-12", "format": "cas", "duree": 180, "label": "Examen · cas pratique 3 h" }
    }
  ],
  "items": [ … ]
}
```

- `id` du pack : unique, en minuscules, sans espace. Les `id` des contenus intégrés (`l3-majeures`, `l3-majeures-plus`, `l3-mineures`, `mode-colle-majeures`, `l3-mineures-blancs`) sont réservés : l'appli refuse l'import.
- `version` : un entier, à augmenter à chaque correction. Avec la synchronisation, la version la plus haute d'un même pack l'emporte sur tous les appareils.
- `matieres[].id` : court et stable. Les items s'y rattachent par `"matiere"`. Un item peut viser une matière déjà présente dans l'appli sans la redéclarer (simple avertissement).
- `ordre` (facultatif) : les matières sont triées par date d'examen, puis par `ordre`, puis par nom.
- `chapitres[].id` : unique dans la matière. `noyau`, `pieges` et `tableau` sont du HTML simple et facultatifs. Le noyau s'affiche au premier contact avec le chapitre, le tableau sur la page du chapitre.
  - Balises gardées : `b i em strong u ul ol li p br table thead tbody tr td th h3 h4 span div small sup sub code blockquote`.
  - Les autres balises sont retirées, mais leur texte est gardé.
  - Les images et les scripts sont supprimés.
  - Les seuls attributs conservés sont `class`, `colspan` et `rowspan`.

### Bloc `examen` d'une matière

| Champ | Sens |
|---|---|
| `date` | Jour de l'épreuve, `AAAA-MM-JJ`. Sans date, pas de compte à rebours ni de programme calé sur l'examen. |
| `format` | `cas`, `dissertation`, `commentaire`, `qcm` ou `oral`. Il décide des exercices de méthode proposés chaque jour. |
| `duree` | Durée de l'épreuve, en minutes. |
| `label` | Intitulé affiché. |
| `debut` (facultatif) | Matière en pause jusqu'à ce jour : absente du programme du jour avant cette date. |
| `fond` (facultatif) | Jour où toutes les notions doivent avoir été vues une fois. Par défaut, 7 jours avant l'examen. |
| `methode` (facultatif) | Jour à partir duquel les exercices de méthode arrivent chaque jour. Par défaut, 9 jours avant l'examen. |
| `minutes` (facultatif) | Temps visé par jour pour la matière. Il plafonne le nombre de questions de mémoire. |
| `compo` (facultatif) | Composition de la note, pour afficher la note à obtenir (voir ci-dessous). |

Format de `compo` :

```json
[ { "l": "Partiel", "coef": 60, "cible": true }, { "l": "TD", "coef": 40, "note": 12 } ]
```

- `coef` : le poids de l'épreuve, en %.
- `note` : la note sur 20, si elle est connue.
- `hyp` : la note supposée, à défaut de note connue.
- `cible: true` : marque l'épreuve dont l'appli calcule la note à obtenir.

L'appli recopie ce bloc **une seule fois**, quand la matière apparaît pour la première fois. Ensuite, l'examen se règle dans l'appli, avec le bouton « Modifier » de la page de la matière. Réimporter un pack avec une autre date ne change pas un examen déjà enregistré.

## Les six types d'items

Champs communs :

- `id` : unique dans tous les packs ; préfixe-le par la matière, ex. `sur.n001`.
- `type`.
- `matiere`.
- `chapitre` : facultatif.
- `source` : le texte, l'article ou l'arrêt ; facultatif mais recommandé.

### 1. `notion` (mémoire : QCM, vrai/faux, mot exact, réponse écrite)

```json
{
  "id": "sur.n001", "type": "notion", "matiere": "sur", "chapitre": "sur1",
  "titre": "Caractère accessoire du cautionnement",
  "question": "La caution peut-elle opposer au créancier la nullité de l'obligation principale ?",
  "reponse": "Oui, elle peut opposer les exceptions inhérentes à la dette",
  "leurres": ["Non, son engagement reste autonome de la dette", "Oui, mais à la condition d'être caution solidaire", "Non, sauf clause contraire stipulée dans l'acte"],
  "explication": "Depuis la réforme de 2021, la caution peut opposer au créancier toutes les exceptions, personnelles ou inhérentes à la dette, qui appartiennent au débiteur ; la nullité de l'obligation principale en fait partie.",
  "source": "Art. 2298 C. civ.",
  "vf": { "enonce": "La caution ne peut jamais opposer la nullité de la dette principale.", "vrai": false },
  "trou": { "phrase": "La caution peut opposer les exceptions ___ à la dette.", "reponses": ["inhérentes"] },
  "mots_cles": ["+", ["exception", "opposer"], ["inherent"]]
}
```

- `leurres` : **3**, plausibles, **de même longueur** que la bonne réponse. Aucun mot absolu (« toujours », « jamais », « seulement »…) ne doit figurer seulement dans les leurres. L'appli tire 3 leurres et mélange l'ordre à chaque affichage. Il en faut au moins 2.
- `vf` et `trou` : facultatifs mais très utiles, car ce sont les formats plus durs quand la notion progresse. `vf.vrai` vaut `true` ou `false`. La phrase à trou contient **un seul** `___` et au moins une réponse acceptée.
- `mots_cles` : sert à corriger la réponse écrite ; voir la section suivante.

### Les `mots_cles` (réponse écrite)

Exemple : `[["requalif", "cdi"], ["delai"]]`. C'est une liste de **groupes**.

**Les groupes**
- Chaque groupe doit être trouvé dans la réponse.
- Dans un groupe, une seule **variante** suffit : ici, « requalif » **ou** « cdi », **et** « delai ».
- Une variante de plusieurs mots (`"vice cache"`) doit apparaître dans cet ordre, mots côte à côte.

**Comment un mot est reconnu**
- Écrire des débuts de mots sans accents : `"requalif"` accepte « requalifier » et « requalification ».
- Sur un mot-clé de 6 lettres ou plus, une faute de frappe est tolérée.
- Les nombres doivent être exacts. Les nombres écrits en lettres sont reconnus : « trois » vaut `"3"`.
- Un mot-clé d'un seul mot précédé d'une négation (« pas », « ne », « jamais », « sans », « aucun »…) ne compte pas.
- « ne … que » est une restriction, pas une négation : « elle n'est tenue que de… » compte bien.

**Réponse qui commence par oui ou non**
- Mettre `"+"` (oui attendu) ou `"-"` (non attendu) en tête : `["+", [..], [..]]`.
- Une réponse qui commence par le contraire est fausse.
- Une réponse qui ne commence ni par oui ni par non est corrigée sur les groupes seuls.

**La note**
- Juste : tous les groupes trouvés.
- Incomplète : au moins la moitié.
- À revoir : moins de la moitié.

**À éviter**
- Une liste à plat comme `["a", "b"]` : chaque mot devient un groupe obligatoire. Pour des variantes, écrire `[["a", "b"]]`. Le contrôle du pack le signale.
- La forme objet `{ "groupes": [[…]], "polarite": "+" }` est aussi acceptée.

### 2. `classement` (défis : ranger une situation dans une catégorie)

```json
{ "id": "sur.d1#0", "type": "classement", "matiere": "sur", "serie": "Sûreté personnelle ou réelle ?", "consigne": "Qualifie la garantie.",
  "categories": ["Sûreté personnelle", "Sûreté réelle"], "enonce": "Une hypothèque sur l'immeuble du débiteur.", "bonne": 1, "explication": "…" }
```

- `bonne` : le rang de la bonne catégorie, en comptant à partir de 0.
- 2 à 6 catégories. Au-delà de 6, pas de raccourci clavier.

### 3. `conditions` (citer toutes les conditions d'une règle)

```json
{ "id": "sur.c01", "type": "conditions", "matiere": "sur", "chapitre": "sur1",
  "question": "Donne les conditions de …",
  "conditions": [ { "libelle": "Première condition", "mots_cles": [["mot", "variante"]] } ],
  "exception": { "libelle": "L'exception que l'adversaire invoquera", "mots_cles": [["mot"]] },
  "explication": "…", "source": "Art. … C. civ." }
```

- Chaque condition a un `libelle` et des `mots_cles`.
- `exception` est facultative, mais son absence est signalée : voir la règle 2.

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

- Obligatoires : `faits`, `question`, `probleme` et `regle`.
- `forme` et `date` : seulement quand ils comptent (forme sociale, régime dans le temps).
- Une étape sans `mots_cles` vaut 50 % dès qu'elle est remplie. Mets-en partout.

### 5. `plan` (plan express de dissertation, 12 minutes)

```json
{ "id": "sur.pl01", "type": "plan", "matiere": "sur", "chapitre": "sur1", "minutes": 12,
  "sujet": "Le cautionnement, sûreté accessoire",
  "reference": { "problematique": "…?", "I": "…", "IA": "…", "IB": "…", "II": "…", "IIA": "…", "IIB": "…" },
  "notions": [ { "libelle": "Notion attendue (texte, arrêt)", "mots_cles": [["…"]] } ],
  "pieges": ["Erreur fréquente…"], "explication": "…" }
```

- Obligatoires : `sujet`, `problematique`, `I` et `II`.
- La problématique est une question.

### 6. `examen` (examen blanc minuté, sujet caché jusqu'au départ)

```json
{ "id": "sur.ex1", "type": "examen", "matiere": "sur", "titre": "Examen blanc n° 1", "format": "cas", "duree": 180,
  "sujet": "Texte du sujet (sauts de ligne conservés).",
  "etapes": [ { "libelle": "Lire et qualifier", "minutes": 20 }, { "libelle": "Rédaction", "minutes": 150 } ],
  "consignes": "Documents autorisés…", "grille": ["Point de contrôle…"], "corrige": "<p>Éléments de corrigé (HTML simple), montrés après l'examen.</p>" }
```

- Obligatoires : `titre` et `sujet`.
- Les étapes ne dépassent pas la durée.
- Sans `grille`, l'appli prend sa grille par défaut du format.
- Le chrono suit l'heure réelle : il continue écran verrouillé ou appli fermée.

## Erreurs et avertissements

**Erreur** : l'import est refusé, et le contrôle dit quel item corriger. Cas d'erreur :

- un JSON invalide ;
- `format` ou `id` absent ;
- un `id` d'item en double ;
- un type inconnu ;
- un champ obligatoire manquant ;
- une liste attendue qui n'en est pas une, par exemple `"leurres": "a, b"`.

**Avertissement** : l'import reste possible, mais l'item mérite une correction. Cas d'avertissement :

- le QCM a un indice de surface : la bonne réponse est nettement la plus longue ou la plus courte, ou un mot absolu ne figure que dans les leurres ;
- il y a moins de 3 leurres, ou un leurre en double ;
- un vrai/faux n'a pas de réponse claire ;
- une phrase à trou a plusieurs trous, ou n'a aucune réponse ;
- les `mots_cles` sont mal formés : liste à plat, groupe vide ;
- une condition ou une notion attendue n'a pas de `mots_cles` ;
- il manque l'exception ;
- un problème ou une problématique n'est pas formulé comme une question ;
- une date est illisible, ou un format d'examen est inconnu ;
- un chapitre ou une matière n'est pas déclaré ;
- deux questions sont identiques.

## Vérifier un pack

```sh
node tools/check-pack.js mon-pack.json [autre.json …] [--strict]
```

- Rien à installer : Node 18 ou plus suffit.
- L'outil affiche les matières, le nombre d'items par type, puis les erreurs et les avertissements.
- Il accepte un JSON entouré de balises de code.
- Code de sortie : 1 en cas d'erreur, ou aussi en cas d'avertissement avec `--strict`.

## Règles de qualité (à respecter par Claude)

1. Rien d'inventé : tout vient du cours fourni ou des textes officiels. Chaque article et chaque arrêt est vérifié sur Légifrance ou Judilibre, et ce qui n'a pas pu l'être est signalé.
2. Toujours la règle **et** son exception ou sa limite.
3. QCM sans indice de surface : longueurs équilibrées, pas de mot absolu propre aux leurres.
4. Langage simple, sans métaphore.
5. Le droit en vigueur à la date de l'examen : vérifier la version de chaque article. Attention aux textes réformés, comme les contrats en 2016 et les sûretés en 2021.
6. Un fichier JSON valide, sans commentaire. Le passer dans `tools/check-pack.js` : zéro erreur, et chaque avertissement corrigé ou justifié.
