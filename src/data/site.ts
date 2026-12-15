// Coordonnées de l'entreprise : un seul endroit à modifier avant la mise en ligne.
// Le numéro 04 65 71 xx xx appartient à la plage que l'ARCEP réserve à la fiction :
// il ne sonne chez personne. Remplacez-le par le vrai numéro.
export const site = {
  name: 'Aigo',
  legalName: 'Aigo Piscines',
  tagline: 'Piscinistes dans les Alpilles',
  url: 'https://www.aigo-piscines.fr',
  phone: '04 65 71 20 26',
  phoneIntl: '+33465712026',
  email: 'bonjour@aigo-piscines.fr',
  // À compléter : adresse de l'atelier (laissée vide, elle n'est pas affichée tant qu'elle est vide).
  street: '',
  postalCode: '13210',
  city: 'Saint-Rémy-de-Provence',
  region: 'Provence-Alpes-Côte d’Azur',
  geo: { lat: 43.7887, lng: 4.8317 },
  hours: [
    { days: 'Lundi au vendredi', time: '8 h – 18 h' },
    { days: 'Samedi (juin à août)', time: '8 h – 12 h' },
  ],
  openingSchema: [
    { dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '18:00' },
  ],
};

export type Commune = { name: string; slug: string; lat: number; lng: number; km: number };

// Communes desservies, avec la distance routière approximative depuis l'atelier.
export const communes: Commune[] = [
  { name: 'Saint-Rémy-de-Provence', slug: 'saint-remy-de-provence', lat: 43.789, lng: 4.832, km: 0 },
  { name: 'Les Baux-de-Provence', slug: 'les-baux-de-provence', lat: 43.744, lng: 4.795, km: 9 },
  { name: 'Eygalières', slug: 'eygalieres', lat: 43.761, lng: 4.95, km: 12 },
  { name: 'Maussane-les-Alpilles', slug: 'maussane-les-alpilles', lat: 43.722, lng: 4.806, km: 11 },
  { name: 'Paradou', slug: 'paradou', lat: 43.716, lng: 4.787, km: 13 },
  { name: 'Mouriès', slug: 'mouries', lat: 43.69, lng: 4.87, km: 17 },
  { name: 'Fontvieille', slug: 'fontvieille', lat: 43.727, lng: 4.709, km: 18 },
  { name: 'Saint-Étienne-du-Grès', slug: 'saint-etienne-du-gres', lat: 43.782, lng: 4.725, km: 10 },
  { name: 'Maillane', slug: 'maillane', lat: 43.833, lng: 4.783, km: 7 },
  { name: 'Graveson', slug: 'graveson', lat: 43.851, lng: 4.772, km: 10 },
  { name: 'Eyragues', slug: 'eyragues', lat: 43.841, lng: 4.842, km: 7 },
  { name: 'Châteaurenard', slug: 'chateaurenard', lat: 43.882, lng: 4.855, km: 12 },
  { name: 'Noves', slug: 'noves', lat: 43.877, lng: 4.902, km: 13 },
  { name: 'Saint-Andiol', slug: 'saint-andiol', lat: 43.834, lng: 4.946, km: 12 },
  { name: 'Cabannes', slug: 'cabannes', lat: 43.858, lng: 4.951, km: 14 },
  { name: 'Mollégès', slug: 'molleges', lat: 43.808, lng: 4.942, km: 10 },
  { name: 'Plan-d’Orgon', slug: 'plan-d-orgon', lat: 43.812, lng: 5.0, km: 15 },
  { name: 'Orgon', slug: 'orgon', lat: 43.791, lng: 5.039, km: 19 },
  { name: 'Aureille', slug: 'aureille', lat: 43.707, lng: 4.946, km: 19 },
  { name: 'Tarascon', slug: 'tarascon', lat: 43.806, lng: 4.66, km: 16 },
];

export const nav = [
  { href: '/entretien-piscine/', label: 'Entretien' },
  { href: '/depannage-piscine/', label: 'Dépannage' },
  { href: '/construction-piscine/', label: 'Construction' },
  { href: '/renovation-piscine/', label: 'Rénovation' },
  { href: '/pieces-et-equipements/', label: 'Pièces' },
  { href: '/conseils/', label: 'Conseils' },
];

export const services = [
  {
    n: '01',
    href: '/entretien-piscine/',
    title: 'Entretien',
    line: 'Un passage par semaine, de la remise en route d’avril à l’hivernage.',
    photo: 'bassin-mur-pierre-cypres',
  },
  {
    n: '02',
    href: '/depannage-piscine/',
    title: 'Dépannage',
    line: 'Eau verte, fuite, pompe qui ne démarre plus : diagnostic sous 48 h.',
    photo: 'lumiere-sous-eau',
  },
  {
    n: '03',
    href: '/construction-piscine/',
    title: 'Construction',
    line: 'Bassins maçonnés en béton armé, dessinés pour la maison et le terrain.',
    photo: 'villa-contemporaine-piscine',
  },
  {
    n: '04',
    href: '/renovation-piscine/',
    title: 'Rénovation',
    line: 'Liner, membrane armée, margelles, local technique remis à neuf.',
    photo: 'piscine-terrasse-pierre-soir',
  },
  {
    n: '05',
    href: '/pieces-et-equipements/',
    title: 'Pièces et équipements',
    line: 'Pompes, filtres, électrolyseurs, robots. Fournis et posés.',
    photo: 'bassin-couloir-vue-aerienne',
  },
];
