import { FORMULES, MENUS_FETES, menusFetesActifs } from '../data/products';
import { round2 } from './format';
import { candidates, type Moment, type ProposalLine } from './simulator';

/**
 * Commande express : occasion + nombre de personnes → 3 menus complets, prix total calculé.
 * Réutilise les recettes du simulateur (lib/simulator.ts) et les menus de fêtes (data/products.ts).
 */

export type Occasion = 'petit-dej' | 'dejeuner' | 'seminaire' | 'fetes';

export interface OccasionDef {
  id: Occasion;
  label: string;
  sousTitre: string;
  image: string;
}

export const OCCASIONS = (now = new Date()): OccasionDef[] => [
  ...(menusFetesActifs(now)
    ? [{ id: 'fetes' as const, label: 'Fin d’année', sousTitre: 'Menus de fêtes', image: '/realisations/plateau-patisseries.jpg' }]
    : []),
  { id: 'dejeuner', label: 'Déjeuner', sousTitre: 'Plateaux repas', image: '/realisations/plateaux-repas.jpg' },
  { id: 'seminaire', label: 'Séminaire', sousTitre: 'Buffets à partager', image: '/realisations/buffet-entreprise.jpg' },
  { id: 'petit-dej', label: 'Petit-déjeuner', sousTitre: 'Accueil & brunch', image: '/realisations/plateau-fruits.jpg' },
];

/** Photo affichée sur chaque menu proposé (absente = dégradé de repli) */
export const IMAGE_MENU: Record<string, string> = {
  'formule-sandwich': '/produits/sandwich.jpg',
  'plateau-shawarma': '/plateaux/shawarma.jpg',
  'plateau-signature': '/realisations/plateaux-repas.jpg',
  'buffet-classique': '/realisations/buffet-entreprise.jpg',
  'buffet-standard': '/realisations/plateaux-repas.jpg',
  'buffet-prestige': '/realisations/mignardises.jpg',
  cocktail: '/produits/samoussa-viande.jpg',
  'petit-dej-plus': '/produits/salade-de-fruits.jpg',
  brunch: '/realisations/plateau-fruits.jpg',
  'menu-fetes-medina': '/produits/sfiha-viande.jpg',
  'menu-reveillon-prestige': '/realisations/plateau-patisseries.jpg',
};

export interface ExpressMenu {
  key: string;
  titre: string;
  description: string;
  lignes: ProposalLine[];
  totalHT: number;
  parPersonne: number;
  recommande: boolean;
  /** Ce qui est inclus (buffets et menus de fêtes), affiché en liste à cocher */
  contenu?: string[];
}

/** Menus proposés par occasion, dans l’ordre d’affichage ; le recommandé est mis en avant */
const CLES: Record<Exclude<Occasion, 'fetes'>, { moment: Moment; cles: string[]; recommande: string }> = {
  'petit-dej': { moment: 'petit-dej', cles: ['petit-dej', 'petit-dej-plus', 'brunch'], recommande: 'brunch' },
  dejeuner: { moment: 'dejeuner', cles: ['formule-sandwich', 'plateau-shawarma', 'plateau-signature'], recommande: 'plateau-shawarma' },
  seminaire: { moment: 'evenement', cles: ['buffet-classique', 'buffet-standard', 'buffet-prestige', 'cocktail'], recommande: 'buffet-standard' },
};

/** `vege` : convives végétariens (pris en compte pour les plateaux du déjeuner) */
export function menusExpress(occasion: Occasion, personnes: number, vege = 0): ExpressMenu[] {
  const n = Math.max(1, Math.floor(personnes));

  let menus: Omit<ExpressMenu, 'recommande'>[];
  let recommande: string;

  if (occasion === 'fetes') {
    menus = MENUS_FETES.filter((f) => n >= (f.minPersonnes ?? 1)).map((f) => ({
      key: f.id,
      titre: f.nom,
      description: `Menu complet, dès ${f.minPersonnes ?? 1} personnes`,
      contenu: f.contenu,
      lignes: [{ id: f.id, quantite: n }],
      totalHT: round2(f.prix * n),
      parPersonne: f.prix,
    }));
    recommande = MENUS_FETES.find((f) => f.highlight)?.id ?? '';
  } else {
    const def = CLES[occasion];
    const dispo = candidates({ personnes: n, budget: 0, moment: def.moment, vege: Math.min(n, Math.max(0, vege)) });
    menus = def.cles
      .map((k) => dispo.find((c) => c.key === k))
      .filter((m): m is NonNullable<typeof m> => !!m)
      .slice(0, 3)
      .map((m) => {
        const formule = FORMULES.find((f) => f.id === m.key);
        return formule ? { ...m, contenu: formule.contenu } : m;
      });
    recommande = def.recommande;
  }

  if (!menus.some((m) => m.key === recommande)) recommande = menus[Math.min(1, menus.length - 1)]?.key ?? '';
  return menus.map((m) => ({ ...m, recommande: m.key === recommande }));
}

/** Créneaux de livraison proposés en un clic, selon l’occasion */
export const CRENEAUX: Record<Occasion, string[]> = {
  'petit-dej': ['08:00', '08:30', '09:00', '09:30'],
  dejeuner: ['11:30', '12:00', '12:30', '13:00'],
  seminaire: ['11:30', '12:00', '12:30', '18:30', '19:00'],
  fetes: ['12:00', '12:30', '18:30', '19:00', '19:30'],
};

/** `nb` jours de livraison consécutifs à partir de `debutISO` (AAAA-MM-JJ) */
export function prochainsJours(debutISO: string, nb = 6): { iso: string; jour: string; date: string }[] {
  const [a, m, j] = debutISO.split('-').map(Number) as [number, number, number];
  return Array.from({ length: nb }, (_, i) => {
    const d = new Date(a, m - 1, j + i, 12);
    const pad = (x: number) => String(x).padStart(2, '0');
    return {
      iso: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      jour: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''),
      date: d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', ''),
    };
  });
}

/** Fichier agenda (.ics) de la livraison, à l’heure locale de Paris */
export function fichierAgenda(e: { titre: string; dateISO: string; heure: string; adresse: string; description: string }): string {
  const debut = `${e.dateISO.replace(/-/g, '')}T${e.heure.replace(':', '')}00`;
  const [h, min] = e.heure.split(':').map(Number) as [number, number];
  const fin = `${e.dateISO.replace(/-/g, '')}T${String(Math.min(23, h + 1)).padStart(2, '0')}${String(min).padStart(2, '0')}00`;
  const esc = (t: string) => t.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Medina Fusion//Traiteur//FR',
    'BEGIN:VEVENT',
    `UID:mf-${debut}-${Math.random().toString(36).slice(2)}@medinafusion.com`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;TZID=Europe/Paris:${debut}`,
    `DTEND;TZID=Europe/Paris:${fin}`,
    `SUMMARY:${esc(e.titre)}`,
    `LOCATION:${esc(e.adresse)}`,
    `DESCRIPTION:${esc(e.description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
