import { describe, expect, it } from 'vitest';
import { collected, computeBudget, foodFits } from './budget';
import type { Guest, Option, Party } from './party';

const guest = (over: Partial<Guest> = {}): Guest => ({ name: 'x', status: 'yes', pay: 'share', ...over });
const option = (over: Partial<Option>): Option => ({ category: 'extra', name: 'x', stage: 'idea', per: 'total', ...over });
const record = <T>(items: T[]) => Object.fromEntries(items.map((item, i) => [`k${i}`, item]));
const party = (over: Partial<Party> = {}): Party => ({ id: 'p', owner: 'o', name: 'Fête', createdAt: 0, ...over });

// 18 parts normales, un organisateur à 150 €, une personne fêtée invitée
const twenty = [...Array(18).fill(guest()), guest({ pay: 'fixed', amount: 150 }), guest({ pay: 'free' })];
const gite = option({ category: 'place', name: 'Gîte', price: 300 });

describe('computeBudget', () => {
  it('calcule ce qui reste pour le repas', () => {
    const { scenarios } = computeBudget(party({ share: 30, guests: record(twenty), options: { gite }, chosen: { place: 'gite' } }));
    expect(scenarios).toHaveLength(1);
    expect(scenarios[0]).toMatchObject({ heads: 20, shares: 18, income: 690, left: 390 });
  });

  it('donne une fourchette quand il y a des peut-être, et ignore les non', () => {
    const guests = record([...twenty, ...Array(5).fill(guest({ status: 'maybe' })), guest({ status: 'no', pay: 'fixed', amount: 999 })]);
    const { scenarios } = computeBudget(party({ share: 30, guests, options: { gite }, chosen: { place: 'gite' } }));
    expect(scenarios.map(s => [s.heads, s.left])).toEqual([[20, 390], [25, 540]]);
  });

  it('démarre avec une simple estimation, sans aucun nom', () => {
    expect(computeBudget(party()).scenarios).toEqual([]);
    expect(computeBudget(party({ estimate: 20, share: 10 })).scenarios[0]).toMatchObject({ heads: 20, shares: 20, income: 200 });
  });

  it("complète la liste avec l'estimation, sans jamais compter double", () => {
    const guests = record([guest(), guest(), guest({ status: 'maybe' })]);
    expect(computeBudget(party({ estimate: 10, guests })).scenarios.map(s => s.heads)).toEqual([2, 10]);
    expect(computeBudget(party({ estimate: 2, guests })).scenarios.map(s => s.heads)).toEqual([2, 3]);
  });

  it('ne compte que la piste retenue, mais tous les extras, par personne ou au total', () => {
    const options = {
      gite,
      chateau: option({ category: 'place', price: 5000 }),
      raclette: option({ category: 'food', price: 12, per: 'guest' }),
      sono: option({ price: 80 }),
      boissons: option({ price: 5, per: 'guest' }),
    };
    const budget = computeBudget(party({ estimate: 10, share: 60, options, chosen: { place: 'gite', food: 'raclette' } }));
    expect(budget.scenarios[0]).toMatchObject({ place: 300, food: 120, extras: 130, spent: 550, left: 50, fairShare: 55 });
    expect(budget.foodChosen).toBe(true);
  });

  it('arrondit la part équitable au centime supérieur', () => {
    const budget = computeBudget(party({ estimate: 3, options: { a: option({ price: 100 }) } }));
    expect(budget.scenarios[0]!.fairShare).toBe(33.34);
    expect(budget.scenarios[0]!.left).toBeUndefined();
  });

  it('ne divise pas par zéro si personne ne paie de part', () => {
    const budget = computeBudget(party({ guests: record([guest({ pay: 'free' })]), options: { a: option({ price: 10 }) } }));
    expect(budget.scenarios[0]!.fairShare).toBeUndefined();
  });

  it('signale les dépenses sans prix', () => {
    const options = { gite: option({ category: 'place', name: 'Gîte' }), dj: option({ name: 'DJ' }) };
    expect(computeBudget(party({ estimate: 1, options, chosen: { place: 'gite' } })).unpriced).toEqual(['Gîte', 'DJ']);
  });
});

describe('foodFits', () => {
  const guests = record([...twenty, ...Array(5).fill(guest({ status: 'maybe' }))]);
  const budget = computeBudget(party({ share: 30, guests, options: { gite }, chosen: { place: 'gite' } }));
  const food = (price?: number) => foodFits(option({ category: 'food', price, per: 'guest' }), budget);

  it('compare chaque idée à ce qui reste', () => {
    expect([food(19.5), food(21), food(22), food()]).toEqual(['yes', 'depends', 'no', undefined]);
  });
});

describe('collected', () => {
  it("suit l'argent des invités qui ont dit oui", () => {
    const guests = record([guest({ paid: true }), guest(), guest({ pay: 'fixed', amount: 150, paid: true }), guest({ pay: 'free', paid: true }), guest({ status: 'maybe', paid: true })]);
    expect(collected(party({ share: 30, guests }))).toEqual({ expected: 210, received: 180 });
  });
});
