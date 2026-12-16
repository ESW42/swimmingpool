// /llms.txt : résumé du site pour les assistants IA (format llmstxt.org), généré depuis les mêmes données que les pages.
import type { APIRoute } from 'astro';
import { site, communes, services } from '../data/site';
import { articles } from '../data/articles';

export const GET: APIRoute = () => {
  const u = (p: string) => `${site.url}${p}`;
  const body = `# ${site.legalName}

> ${site.legalName} (« Aigo ») est une entreprise de piscinistes installée à ${site.city} (${site.postalCode}, Bouches-du-Rhône). Elle entretient, dépanne, construit et rénove des piscines dans un rayon d’environ 20 km : Alpilles, Montagnette et val de Durance.

Faits utiles :
- Entretien : un passage par semaine de mai à septembre, compte rendu après chaque visite ; remise en route en avril, hivernage en octobre-novembre.
- Dépannage : sous 48 heures en saison, souvent le lendemain ; priorité aux clients sous contrat.
- Construction : piscines maçonnées en béton armé, chantier de 6 à 10 semaines, garantie décennale.
- Devis gratuit, envoyé sous 48 heures ouvrées.
- Téléphone : ${site.phone} (lundi-vendredi 8 h-18 h ; samedi matin en juin, juillet et août). E-mail : ${site.email}
- Communes desservies : ${communes.map((c) => c.name).join(', ')}.

## Métiers
${services.map((s) => `- [${s.title}](${u(s.href)}): ${s.line}`).join('\n')}
- [Zone d’intervention](${u('/zone-d-intervention/')}): les ${communes.length} communes et les distances depuis l’atelier.
- [Contact et devis](${u('/contact/')}): formulaire, téléphone, horaires.

## Conseils
${articles.map((a) => `- [${a.title}](${u(`/conseils/${a.slug}/`)}): ${a.description}`).join('\n')}

## Optional
- [Plan du site](${u('/plan-du-site/')})
- [Mentions légales](${u('/mentions-legales/')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
