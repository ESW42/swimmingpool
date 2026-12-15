# Aigo Piscines — site vitrine

Site statique Astro pour un pisciniste fictif installé à Saint-Rémy-de-Provence (13210).

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # sortie dans dist/
```

## À compléter avant la mise en ligne

- `src/data/site.ts` : téléphone (le numéro actuel est dans une plage réservée à la fiction), adresse de l'atelier, domaine.
- `astro.config.mjs` et `public/robots.txt` : domaine définitif.
- `src/pages/mentions-legales.astro` : forme juridique, SIRET, directeur de publication, hébergeur.
- `src/pages/contact.astro` : `FORM_ENDPOINT` (Formspree, Netlify Forms…). Vide, le formulaire ouvre la messagerie.

## Ressources

- Photos : Unsplash et Pexels (licences gratuites, usage commercial autorisé), optimisées en AVIF/WebP au build.
- Polices sous licence OFL : Sprat et Apfel Grotezk (Collletttivo), Compagnon (Velvetyne). Licences dans `public/fonts/`.
- Animation de l'eau : WebGL2 maison (`src/scripts/water.js`), image fixe si pas de GPU ou en mouvement réduit.
