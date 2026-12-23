# Portfolio de Mohamed Anes El Marzouki

En ligne : https://mohamed-el-marzouki.github.io/

Site statique, sans étape de build : une maquette en 3D (three.js), en français et en anglais, de jour et de nuit.

Neuf parcelles : huit projets et une libre, qui mène au contact. « Atrium » est un nom d’emprunt.

## Fichiers

- `index.html` : la page
- `css/` : les styles
- `js/` : les textes (`textes.js`), la maquette (`scene.js`), un fichier par projet (`parcelles/`), la frise du parcours et le jeu des compétences
- `assets/` : captures d'écran, portrait et polices
- `portfolio/CV-Mohamed-El-Marzouki.html` : le CV (page), `.pdf` : la même en PDF, à réimprimer depuis Chrome (A4, sans marges, arrière-plans) après chaque changement
- `vendor/` : three.js et sa licence

## Voir le site sur son ordinateur

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000

## Mise en ligne

GitHub Pages publie la branche `main`. La version précédente du site est gardée dans la branche `ancien-site`.
