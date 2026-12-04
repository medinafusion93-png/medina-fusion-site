export type CategoryId =
  | 'entrees-froides'
  | 'entrees-chaudes'
  | 'sandwichs'
  | 'plateaux'
  | 'brochettes'
  | 'desserts'
  | 'boissons'
  | 'materiel';

export interface Product {
  id: string;
  nom: string;
  prix: number;
  /** Unité affichée à côté du prix : "200g", "4 pièces", "pièce"… */
  unite?: string;
  description?: string;
  /** Chemin relatif à /public (ex. "/plateaux/signature.jpg") */
  image?: string;
  badge?: string;
  /**
   * Choix obligatoire (ex. viande / poulet). Chaque choix devient une ligne de panier
   * distincte, d’id `${id}:${choix.id}` — ex. « Plateau Shawarma — Poulet ».
   */
  options?: ProductOption;
}

export interface ProductOption {
  /** Libellé affiché au-dessus des choix, ex. « Beignets » */
  label: string;
  /** Préfixe dans le nom de ligne panier (défaut : label en minuscules ; '' pour aucun) */
  prefixe?: string;
  choix: { id: string; nom: string }[];
}

export interface ProductCategory {
  id: CategoryId;
  titre: string;
  sousTitre?: string;
  icon: string;
  /** "photo" = cartes visuelles larges (plateaux), "list" = lignes compactes */
  layout: 'list' | 'photo';
  produits: Product[];
}

export interface Formule {
  id: string;
  nom: string;
  icon: string;
  prix: number;
  /** Prix barré (optionnel : sans lui, pas d'affichage d'économie) */
  prixBarre?: number;
  /** Affiche la mention « Offre de lancement » */
  lancement?: boolean;
  minPersonnes: number;
  contenu: string[];
  badge?: string;
  highlight?: boolean;
}

/** Tout ce qui peut aller dans le panier : produit à la carte ou formule */
export interface Orderable {
  id: string;
  nom: string;
  prix: number;
  /** Quantité minimale dès qu'on commande (formules : nombre de personnes) */
  min?: number;
}

export interface CartLine {
  id: string;
  nom: string;
  quantite: number;
  prix_unitaire: number;
  /** Ligne ajoutée automatiquement (offre), non modifiable par le client */
  offert?: boolean;
}

export interface CustomerInfo {
  entreprise: string;
  contact: string;
  email: string;
  tel: string;
  date: string;
  /** Heure de livraison souhaitée, format HH:MM */
  heure: string;
  adresse: string;
  parrain: string;
  notes: string;
}

export type OrderType = 'commande' | 'degustation';

export interface OrderPayload {
  entreprise: string;
  contact: string;
  email: string;
  tel: string;
  date: string;
  heure: string;
  adresse: string;
  notes: string;
  parrain?: string;
  /** Jeton du lien d’un e-mail de prospection (relie la demande au prospect) */
  ref?: string;
  items: { nom: string; quantite: number; prix_unitaire: number }[];
  total: number;
  type: OrderType;
}

export type SubmitStatus =
  | { state: 'idle' }
  | { state: 'loading'; type: OrderType }
  | { state: 'success'; type: OrderType; /** 'express' : la commande express affiche son propre écran de remerciement */ source?: 'express' }
  | { state: 'fallback'; type: OrderType }
  | { state: 'invalid'; message: string };
