# Révisions

Outil de révision hors ligne (PWA) : fond du cours en répétition espacée (FSRS), exercices de méthode (squelettes de cas pratique, conditions complètes, plans express), examens blancs minutés, programme du jour recalculé selon les dates d'examen.

- Contenu intégré chiffré (`data.enc`) ; progression, cours importés et sources restent sur l'appareil.
- Ajouter un cours : un pack JSON au format décrit dans `FORMAT_PACK.md`.
- Journées types (`journee.js` pour la logique, `journee-ui.js` pour l'affichage) : séquences d'exercices courts de méthode (dissertation, plans et problématiques à la chaîne sans limite, cas pratique, précolle), corrigées une question à la fois, avec un profil d'erreurs qui oriente les exercices suivants. Les révisions changent de priorité à l'approche de l'examen : à J-3 et J-2, peu de cours et beaucoup de méthode ; à J-1 et le jour même, seulement la forme de l'épreuve. Réglage « Approche des examens » pour revenir à l'ancien programme.
