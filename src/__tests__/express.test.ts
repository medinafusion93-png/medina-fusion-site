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
