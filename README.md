# Semih Avci — Réseaux et cybersécurité

Portfolio statique en français, compatible avec GitHub Pages et un déploiement dans un sous-répertoire. Ouvrir le site depuis un serveur HTTP local, par exemple avec `python3 -m http.server 8080` à la racine.

- `index.html` présente le profil et une sélection de travaux. `projets.html` regroupe les huit projets et les filtres par domaine.
- `projets/` conserve les études de cas, leurs captures et les travaux pratiques. Les certificats et le CV sont servis depuis leurs chemins d’origine.
- `assets/style.css` gère la mise en page et les animations. `assets/site.js` gère la navigation, la copie de l’adresse et les filtres.
- `assets/globe.js` projette les continents et des liaisons illustratives en 3D sur Canvas. Rotation par glissement ou au clavier, pause manuelle et prise en compte du réglage de réduction des animations. Le rendu se suspend lorsque le globe sort de l’écran ou que l’onglet est masqué.
- Les prochaines modifications de la navigation doivent être reportées sur les pages HTML. Les disponibilités sont indiquées sur l’accueil, le profil, le parcours et la page de contact.

## Crédits

Manrope est distribuée sous licence SIL Open Font License, incluse dans `assets/OFL.txt`. Le masque des terres est dérivé de Natural Earth, domaine public, via [world-atlas](https://github.com/topojson/world-atlas). Les illustrations géométriques du catalogue sont des tracés SVG locaux. Aucun service externe de cartographie ni de suivi des visiteurs.

La version précédente est conservée dans la branche `backup/portfolio-2026-12-11-4410696` du dépôt.
