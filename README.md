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
- Polices : Boska (titres) et Switzer (texte), Indian Type Foundry via Fontshare, licence ITF FFL (usage commercial gratuit, fichiers non modifiés). Licence dans `public/fonts/`.
- Mouvement : GSAP (ScrollTrigger, SplitText) et Lenis, piloté par attributs `data-*` (`src/scripts/motion-core.js`). Tout le contenu est visible sans JavaScript ; le mouvement s'arrête si le visiteur demande moins d'animations.
- Boutons en verre liquide : flou et reflet partout, réfraction SVG en plus sur Chrome et Edge.
- `/llms.txt` est généré au build depuis `src/data/` (résumé du site pour les assistants IA).

## Identité

- Nom : Aigo (« eau » en provençal). Le logo est le mot AIGO en capitales, coupé par une ligne d'eau, comme un bord de débordement.
- Couleurs : papier `#f2f0eb`, encre `#0d1215`, une seule teinte propre, le bleu lagon `#17525e`.
