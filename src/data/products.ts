import type { Formule, Orderable, Product, ProductCategory, ProductOption } from '../types';

/**
 * Catalogue traiteur — modifier les prix ici uniquement.
 * Les `id` servent de clé panier : ne pas les changer une fois en production.
 */

const froide = (id: string, nom: string): Product => ({ id, nom, prix: 6, unite: '200g' });
const chaude = (id: string, nom: string): Product => ({ id, nom, prix: 6.5, unite: '4 pièces' });
const sandwich = (id: string, nom: string): Product => ({ id, nom, prix: 7.5, image: '/produits/sandwich.jpg' });
const dessert = (id: string, nom: string, unite?: string): Product => ({ id, nom, prix: 4, unite });

const BEIGNETS: ProductOption = {
  label: 'Beignets',
  choix: [
    { id: 'vegetariens', nom: 'végétariens' },
    { id: 'legumes', nom: 'légumes' },
    { id: 'viande', nom: 'viande' },
    { id: 'fromage', nom: 'fromage' },
  ],
};

/** Id panier d’un produit à options : `plateau-shawarma:poulet` */
export const variantId = (productId: string, choixId: string) => `${productId}:${choixId}`;

export const CATEGORIES: ProductCategory[] = [
  {
    id: 'entrees-froides',
    titre: 'Entrées Froides',
    sousTitre: '6€ les 200g',
    icon: '🥗',
    layout: 'list',
    produits: [
      { ...froide('houmous', 'Houmous'), image: '/produits/houmous.jpg' },
      froide('moutabel', 'Moutabel'),
      { ...froide('labne', 'Labné'), image: '/produits/labne.jpg' },
      froide('taboule', 'Taboulé'),
      { ...froide('salade-chenklich', 'Salade chenklich'), image: '/produits/salade-chenklich.jpg' },
      { ...froide('salade-tunisienne', 'Salade tunisienne'), image: '/produits/salade-tunisienne.jpg' },
      { ...froide('salade-mechouia', 'Salade mechouia'), image: '/produits/salade-mechouia.jpg' },
      { ...froide('omek-houria', 'Omek houria (carottes épicées)'), image: '/produits/omek-houria.jpg' },
      { ...froide('salade-fattouche', 'Salade fattouche'), image: '/produits/salade-fattouche.jpg' },
      { ...froide('feuille-de-vigne', 'Feuille de vigne'), image: '/produits/feuille-de-vigne.jpg' },
      { ...froide('poivrons-farcis', 'Poivrons farcis au fromage'), image: '/produits/poivrons-farcis.jpg' },
    ],
  },
  {
    id: 'entrees-chaudes',
    titre: 'Entrées Chaudes',
    sousTitre: '6,50€ les 4 pièces',
    icon: '🔥',
    layout: 'list',
    produits: [
      chaude('samoussa-fromage', 'Samoussa fromage'),
      { ...chaude('samoussa-viande', 'Samoussa viande'), image: '/produits/samoussa-viande.jpg' },
      { ...chaude('sfiha-viande', 'Sfiha viande'), image: '/produits/sfiha-viande.jpg' },
      chaude('sfiha-fromage', 'Sfiha fromage'),
      { ...chaude('fatayer-epinards', 'Fatayer épinards'), image: '/produits/fatayer-epinards.jpg' },
      { ...chaude('falafel-entree', 'Falafel (entrée)'), image: '/produits/falafel.jpg' },
      chaude('fricassee-tunisienne', 'Fricassée tunisienne'),
      { id: 'batata-harra', nom: 'Batata harra', prix: 6, unite: '200g' },
    ],
  },
  {
    id: 'sandwichs',
    titre: 'Sandwichs',
    sousTitre: '7,50€ — ou en formule à 13€',
    icon: '🥙',
    layout: 'list',
    produits: [
      sandwich('shawarma-viande', 'Shawarma viande'),
      sandwich('shawarma-poulet', 'Shawarma poulet'),
      sandwich('sandwich-halloumi', 'Halloumi'),
      sandwich('sandwich-falafel', 'Falafel'),
      sandwich('sandwich-aubergines', 'Aubergines-pommes de terre'),
      {
        id: 'formule-sandwich',
        nom: 'Formule Sandwich',
        prix: 13,
        description: 'Sandwich au choix + beignet + boisson + dessert',
        badge: 'Formule',
        image: '/produits/sandwich.jpg',
      },
    ],
  },
  {
    id: 'plateaux',
    titre: 'Plateaux Repas Individuels',
    sousTitre: 'Idéal pour vos réunions et déjeuners d’équipe',
    icon: '🍱',
    layout: 'photo',
    produits: [
      {
        id: 'plateau-signature',
        nom: 'Plateau Signature',
        prix: 15.9,
        image: '/plateaux/signature.jpg',
        badge: 'Signature',
        description:
          'Brochette kefta, brochette poulet, houmous, caviar d’aubergine, taboulé, purée d’ail, beignet au choix',
        options: BEIGNETS,
      },
      {
        id: 'plateau-shawarma',
        nom: 'Plateau Shawarma',
        prix: 15.9,
        image: '/plateaux/shawarma.jpg',
        description: 'Shawarma au choix, houmous, fromage blanc concombre, batata hara, purée d’ail',
        options: {
          label: 'Shawarma',
          prefixe: '',
          choix: [
            { id: 'viande', nom: 'Viande' },
            { id: 'poulet', nom: 'Poulet' },
          ],
        },
      },
      {
        id: 'assiette-vegetarienne',
        nom: 'Assiette Végétarienne',
        prix: 12.9,
        image: '/plateaux/vegetarienne.jpg',
        badge: 'Végétarien',
        description: 'Houmous, caviar d’aubergine, fromage blanc concombre, 3 falafels',
      },
      {
        id: 'plateau-sans-gluten-vege',
        nom: 'Plateau Sans Gluten — Végétarien',
        prix: 12.9,
        description: 'Avec falafels',
        image: '/plateaux/sans-gluten.jpg',
        badge: 'Sans gluten',
      },
      {
        id: 'plateau-sans-gluten-viande',
        nom: 'Plateau Sans Gluten — Viande',
        prix: 15.9,
        image: '/plateaux/sans-gluten.jpg',
        badge: 'Sans gluten',
      },
    ],
  },
  {
    id: 'brochettes',
    titre: 'Brochettes à la carte',
    sousTitre: '3,50€ la pièce',
    icon: '🍢',
    layout: 'list',
    produits: [
      { id: 'brochette-poulet', nom: 'Brochette Poulet', prix: 3.5, unite: 'pièce' },
      { id: 'brochette-kefta', nom: 'Brochette Kefta', prix: 3.5, unite: 'pièce' },
    ],
  },
  {
    id: 'desserts',
    titre: 'Desserts',
    sousTitre: '4€',
    icon: '🍰',
    layout: 'list',
    produits: [
      { ...dessert('salade-de-fruits', 'Salade de fruits'), image: '/produits/salade-de-fruits.jpg' },
      { ...dessert('baklawa', 'Baklawa', '3 pièces'), image: '/produits/baklawa.jpg' },
      dessert('mhalabia', 'Mhalabia'),
      dessert('tiramisu', 'Tiramisu'),
      { ...dessert('patisseries-orientales', 'Pâtisseries orientales'), image: '/produits/patisseries-orientales.jpg' },
      { ...dessert('tartelettes-fruits', 'Mini tartelettes fruits'), image: '/produits/mini-tartelettes.jpg' },
      dessert('tartelettes-chocolat', 'Mini tartelettes chocolat'),
    ],
  },
  {
    id: 'boissons',
    titre: 'Boissons',
    icon: '🥤',
    layout: 'list',
    produits: [
      { id: 'citronnade', nom: 'Citronnade maison', prix: 4 },
      { id: 'jus-de-saison', nom: 'Jus de saison', prix: 4 },
      { id: 'eau-plate', nom: 'Eau plate', prix: 2 },
      { id: 'eau-gazeuse', nom: 'Eau gazeuse', prix: 2.5 },
    ],
  },
  {
    // Vaisselle jetable en plastique interdite (loi AGEC) : bois, carton, compostable
    id: 'materiel',
    titre: 'Matériel & Accessoires',
    sousTitre: 'Tout est fourni : vous n’avez rien à acheter à côté',
    icon: '🧺',
    layout: 'list',
    produits: [
      {
        id: 'kit-buffet-complet',
        nom: 'Kit Buffet complet',
        prix: 2,
        unite: 'par pers.',
        badge: 'Tout compris',
        description:
          'Assiette compostable, couverts en bois, serviette, gobelet, nappes et ustensiles de service. Rien à prévoir de votre côté.',
      },
      {
        id: 'kit-couverts',
        nom: 'Kit couverts',
        prix: 1,
        unite: 'par pers.',
        description: 'Fourchette, couteau et cuillère en bois + serviette',
      },
      { id: 'assiette-jetable', nom: 'Assiette compostable', prix: 0.5, unite: 'pièce' },
      { id: 'gobelet-jetable', nom: 'Gobelet carton', prix: 0.3, unite: 'pièce' },
      {
        id: 'chauffe-plat',
        nom: 'Chauffe-plat (location)',
        prix: 25,
        unite: 'pièce',
        description: 'Garde brochettes et plats chauds 2 à 3 h. Combustible inclus, installé à la livraison et récupéré après.',
      },
      { id: 'nappe-buffet', nom: 'Nappe papier buffet', prix: 5, unite: 'pièce' },
      {
        id: 'decoration-buffet',
        nom: 'Décoration du buffet',
        prix: 4,
        unite: 'par pers.',
        description: 'Nappes, présentoirs, compositions florales et fruits de décoration',
      },
      {
        id: 'service-serveur',
        nom: 'Serveur sur place',
        prix: 33.6,
        unite: 'heure',
        description: '1 serveur pour 15 invités, 4 h minimum',
      },
    ],
  },
];

export const FORMULES: Formule[] = [
  {
    id: 'formule-petit-dejeuner',
    nom: 'Formule Petit-Déjeuner',
    icon: '☕',
    prix: 7.9,
    lancement: true,
    minPersonnes: 6,
    contenu: ['Café / thé à volonté', 'Jus d’orange', 'Mini viennoiseries'],
  },
  {
    id: 'formule-brunch',
    nom: 'Formule Brunch',
    icon: '🥐',
    prix: 15,
    lancement: true,
    minPersonnes: 8,
    contenu: [
      'Viennoiseries',
      'Œufs',
      'Entrées froides',
      'Salade de fruits',
      'Jus / café',
      'Touche sucrée',
    ],
  },
  {
    id: 'buffet-classique',
    nom: 'Buffet Classique',
    icon: '🍽️',
    prix: 25,
    lancement: true,
    minPersonnes: 10,
    contenu: ['3 entrées froides au choix', '2 entrées chaudes au choix', '2 brochettes par pers. (poulet & kefta)', 'Batata harra et pain', 'Chauffe-plat offert dès 30 pers.'],
  },
  {
    id: 'buffet-standard',
    nom: 'Buffet Standard',
    icon: '⭐',
    prix: 35,
    lancement: true,
    minPersonnes: 10,
    contenu: ['4 entrées froides au choix', '3 entrées chaudes au choix', '2 brochettes par pers. (poulet & kefta)', 'Batata harra et pain', 'Citronnade maison', 'Dessert', 'Chauffe-plat offert dès 30 pers.'],
    badge: '★ RECOMMANDÉ',
    highlight: true,
  },
  {
    id: 'buffet-prestige',
    nom: 'Buffet Prestige',
    icon: '👑',
    prix: 45,
    lancement: true,
    minPersonnes: 15,
    contenu: ['5 entrées froides au choix', '4 entrées chaudes au choix', '3 brochettes par pers. (poulet & kefta)', 'Batata harra et pain', 'Boissons : citronnade, jus de saison, eaux', 'Dessert + pâtisseries orientales', 'Chauffe-plat offert dès 30 pers.'],
  },
];

/** Menus de Fêtes (fin d'année) — affichés jusqu'à MENUS_FETES_JUSQU_AU */
export const MENUS_FETES: Formule[] = [
  {
    id: 'menu-fetes-medina',
    nom: 'Menu Fêtes Médina',
    icon: '🎄',
    prix: 29,
    minPersonnes: 6,
    contenu: [
      '3 entrées froides : houmous, moutabel, taboulé',
      '2 entrées chaudes : samoussa viande, fatayer épinards',
      'Plat : brochettes poulet & kefta, batata harra',
      'Dessert : baklawa',
      'Citronnade maison',
    ],
  },
  {
    id: 'menu-reveillon-prestige',
    nom: 'Menu Réveillon Prestige',
    icon: '✨',
    prix: 39,
    minPersonnes: 8,
    contenu: [
      '4 entrées froides : houmous, moutabel, taboulé, feuilles de vigne',
      '3 entrées chaudes : samoussa, sfiha, falafel',
      'Plat : assortiment chawarma poulet & viande, brochettes kefta, batata harra',
      'Desserts : pâtisseries orientales assorties, mhalabia',
      'Jus de saison artisanal',
    ],
    badge: '★ RÉVEILLON',
    highlight: true,
  },
];
/** Date limite de commande des menus de fêtes (affichée sur le site) */
export const MENUS_FETES_DATE_LIMITE = '22 décembre';
/** Après cette date, la section et le bandeau de fêtes disparaissent automatiquement */
export const MENUS_FETES_JUSQU_AU = new Date('2027-01-01T00:00:00+01:00');
export const menusFetesActifs = (now = new Date()) => now < MENUS_FETES_JUSQU_AU;

/** Buffets : chauffe-plat offert à partir de ce nombre de convives, 1 par tranche de 20 (voir lib/offres.ts) */
export const CHAUFFE_PLAT_OFFERT_DES = 30;
export const BUFFETS_IDS = ['buffet-classique', 'buffet-standard', 'buffet-prestige'];

/** Index id → article commandable (produits + formules), utilisé par le panier */
export const ORDERABLES = new Map<string, Orderable>(
  [
    ...CATEGORIES.flatMap((c) =>
      c.produits.flatMap((p): Orderable[] =>
        p.options
          ? p.options.choix.map((ch) => ({
              id: variantId(p.id, ch.id),
              nom: `${p.nom} — ${[p.options!.prefixe ?? p.options!.label.toLowerCase(), ch.nom].filter(Boolean).join(' ')}`,
              prix: p.prix,
            }))
          : [{ id: p.id, nom: p.nom, prix: p.prix }],
      ),
    ),
    ...[...FORMULES, ...MENUS_FETES].map((f): Orderable => ({ id: f.id, nom: `${f.nom} (par pers.)`, prix: f.prix, min: f.minPersonnes })),
  ].map((o) => [o.id, o]),
);
