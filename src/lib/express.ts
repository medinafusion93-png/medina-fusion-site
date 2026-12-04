import { MENUS_FETES, menusFetesActifs } from '../data/products';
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
  icon: string;
}

export const OCCASIONS = (now = new Date()): OccasionDef[] => [
  ...(menusFetesActifs(now) ? [{ id: 'fetes' as const, label: 'Repas de fin d’année', sousTitre: 'Menus de fêtes', icon: '🎄' }] : []),
  { id: 'dejeuner', label: 'Déjeuner / réunion', sousTitre: 'Plateaux repas individuels', icon: '🍱' },
  { id: 'seminaire', label: 'Séminaire / événement', sousTitre: 'Buffets à partager', icon: '🎉' },
  { id: 'petit-dej', label: 'Petit-déjeuner', sousTitre: 'Accueil, brunch', icon: '☕' },
];

export interface ExpressMenu {
  key: string;
  titre: string;
  description: string;
  lignes: ProposalLine[];
  totalHT: number;
  parPersonne: number;
  recommande: boolean;
}

/** Menus proposés par occasion, dans l’ordre d’affichage ; le recommandé est mis en avant */
const CLES: Record<Exclude<Occasion, 'fetes'>, { moment: Moment; cles: string[]; recommande: string }> = {
  'petit-dej': { moment: 'petit-dej', cles: ['petit-dej', 'petit-dej-plus', 'brunch'], recommande: 'brunch' },
  dejeuner: { moment: 'dejeuner', cles: ['formule-sandwich', 'plateau-shawarma', 'plateau-signature'], recommande: 'plateau-shawarma' },
  seminaire: { moment: 'evenement', cles: ['buffet-classique', 'buffet-standard', 'buffet-prestige', 'cocktail'], recommande: 'buffet-standard' },
};

export function menusExpress(occasion: Occasion, personnes: number): ExpressMenu[] {
  const n = Math.max(1, Math.floor(personnes));

  let menus: Omit<ExpressMenu, 'recommande'>[];
  let recommande: string;

  if (occasion === 'fetes') {
    menus = MENUS_FETES.filter((f) => n >= (f.minPersonnes ?? 1)).map((f) => ({
      key: f.id,
      titre: f.nom,
      description: f.contenu.join(' · '),
      lignes: [{ id: f.id, quantite: n }],
      totalHT: round2(f.prix * n),
      parPersonne: f.prix,
    }));
    recommande = MENUS_FETES.find((f) => f.highlight)?.id ?? '';
  } else {
    const def = CLES[occasion];
    const dispo = candidates({ personnes: n, budget: 0, moment: def.moment, vege: 0 });
    menus = def.cles
      .map((k) => dispo.find((c) => c.key === k))
      .filter((m): m is NonNullable<typeof m> => !!m)
      .slice(0, 3);
    recommande = def.recommande;
  }

  if (!menus.some((m) => m.key === recommande)) recommande = menus[Math.min(1, menus.length - 1)]?.key ?? '';
  return menus.map((m) => ({ ...m, recommande: m.key === recommande }));
}
