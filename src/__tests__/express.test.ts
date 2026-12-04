import { describe, expect, it } from 'vitest';
import { menusExpress, OCCASIONS } from '../lib/express';

describe('commande express', () => {
  it('propose 3 plateaux pour un déjeuner, avec un seul recommandé', () => {
    const m = menusExpress('dejeuner', 20);
    expect(m.map((x) => x.key)).toEqual(['formule-sandwich', 'plateau-shawarma', 'plateau-signature']);
    expect(m.filter((x) => x.recommande).map((x) => x.key)).toEqual(['plateau-shawarma']);
    expect(m[0]!.totalHT).toBe(260); // 20 × 13 €
  });

  it('propose les 3 buffets dès 15 personnes, le cocktail en dessous de 10', () => {
    expect(menusExpress('seminaire', 20).map((x) => x.key)).toEqual(['buffet-classique', 'buffet-standard', 'buffet-prestige']);
    expect(menusExpress('seminaire', 20).find((x) => x.recommande)?.totalHT).toBe(700);
    const petit = menusExpress('seminaire', 8);
    expect(petit.map((x) => x.key)).toEqual(['cocktail']);
    expect(petit[0]!.recommande).toBe(true);
  });

  it('respecte le minimum de personnes des menus de fêtes', () => {
    expect(menusExpress('fetes', 6).map((x) => x.key)).toEqual(['menu-fetes-medina']);
    const m = menusExpress('fetes', 10);
    expect(m).toHaveLength(2);
    expect(m.find((x) => x.recommande)?.key).toBe('menu-reveillon-prestige');
    expect(m[0]!.totalHT).toBe(290);
  });

  it('masque l’occasion « fêtes » après la période', () => {
    expect(OCCASIONS(new Date('2026-12-10')).map((o) => o.id)).toContain('fetes');
    expect(OCCASIONS(new Date('2027-02-01')).map((o) => o.id)).not.toContain('fetes');
  });
});

import { fichierAgenda, prochainsJours } from '../lib/express';

describe('dates et agenda', () => {
  it('liste des jours consécutifs, changement de mois compris', () => {
    const j = prochainsJours('2026-12-30', 4);
    expect(j.map((x) => x.iso)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(j[0]!.jour).toMatch(/^mer/);
  });

  it('génère un événement agenda d’une heure à l’heure de Paris', () => {
    const ics = fichierAgenda({ titre: 'Buffet, 20 pers.', dateISO: '2026-12-10', heure: '12:30', adresse: '1 rue X; Paris', description: 'Test' });
    expect(ics).toContain('DTSTART;TZID=Europe/Paris:20261210T123000');
    expect(ics).toContain('DTEND;TZID=Europe/Paris:20261210T133000');
    expect(ics).toContain('SUMMARY:Buffet\\, 20 pers.');
    expect(ics).toContain('LOCATION:1 rue X\\; Paris');
  });

  it('prend en compte les végétariens au déjeuner', () => {
    const m = menusExpress('dejeuner', 10, 3).find((x) => x.key === 'plateau-shawarma')!;
    expect(m.lignes.find((l) => l.id === 'assiette-vegetarienne')?.quantite).toBe(3);
  });
});
