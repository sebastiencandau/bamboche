import { describe, expect, it } from 'vitest';
import { computeBudget, foodFits } from './budget';
import type { Guest, Ingredient, Option, Party, ShoppingItem } from './party';
import { crowdOf, crowdsOf, drinkLines, foodLines, glassesOf, otherLines, totalOf } from './shopping';

const guest = (over: Partial<Guest> = {}): Guest => ({ name: 'x', status: 'yes', pay: 'share', ...over });
const many = (count: number, over: Partial<Guest> = {}) => Array.from({ length: count }, () => guest(over));
const record = <T>(items: T[]) => Object.fromEntries(items.map((item, i) => [`k${i}`, item]));
const party = (over: Partial<Party> = {}): Party => ({ id: 'p', owner: 'o', name: 'Fête', createdAt: 0, ...over });
const meal = (ingredients: Ingredient[], over: Partial<Option> = {}): Option =>
  ({ category: 'food', name: 'Raclette', stage: 'idea', per: 'guest', price: 12, serves: 6, ingredients: record(ingredients), ...over });
const drink = (over: Partial<ShoppingItem>): ShoppingItem => ({ section: 'drink', name: 'x', ...over });

const cheese: Ingredient = { name: 'Fromage', qty: 1.2, unit: 'kg', price: 14 };

describe('recette', () => {
  it('passe de 6 personnes au nombre de mangeurs', () => {
    expect(foodLines(meal([cheese]), crowdOf(many(30)))).toEqual([{ id: 'k0', name: 'Fromage', amount: 6, unit: 'kg', price: 14, cost: 84 }]);
    expect(foodLines(meal([cheese]), crowdOf(many(40)))[0]).toMatchObject({ amount: 8, cost: 112 });
  });

  it('ajuste selon les gros et les petits mangeurs', () => {
    const crowd = crowdOf([...many(2), ...many(2, { eats: 'big' }), ...many(4, { eats: 'small' })]);
    expect(crowd).toMatchObject({ heads: 8, eaters: 8 });
    expect(foodLines(meal([cheese]), crowdOf(many(6, { eats: 'big' })))[0]!.amount).toBe(1.8);
  });

  it('achète au kilo ce qui est écrit en grammes, et des pièces entières', () => {
    const lines = foodLines(meal([{ name: 'Beurre', qty: 50, unit: 'g' }, { name: 'Œufs', qty: 4, unit: 'piece' }, { name: 'Crème', qty: 20, unit: 'cl' }]), crowdOf(many(10)));
    expect(lines.map(line => [line.amount, line.unit])).toEqual([[0.09, 'kg'], [7, 'pièce'], [0.34, 'L']]);
    expect(lines[0]!.cost).toBeUndefined();
  });

  it('ne demande rien pour personne, ni sans recette', () => {
    expect(foodLines(meal([cheese]), crowdOf([]))[0]!.amount).toBe(0);
    expect(foodLines(undefined, crowdOf(many(3)))).toEqual([]);
  });
});

describe('boissons', () => {
  const items = record([
    drink({ kind: 'light', pack: 'can', price: 1 }),
    drink({ kind: 'light', pack: 'b75' }),
    drink({ kind: 'soft', pack: 'b150' }),
  ]);

  it('partage la soirée entre les boissons, et garde ce qui est fixé à la main', () => {
    expect(glassesOf(party({ shopping: { items } }))).toEqual({ k0: 3, k1: 3, k2: 6 });
    expect(glassesOf(party({ shopping: { hours: 8, items: { ...items, k0: { ...items.k0!, glasses: 7 } } } }))).toEqual({ k0: 7, k1: 1, k2: 8 });
    expect(glassesOf(party({ shopping: { hours: 2, items: { ...items, k0: { ...items.k0!, glasses: 7 } } } })).k1).toBe(0);
  });

  it('compte en contenants entiers', () => {
    const lines = drinkLines(party({ shopping: { items } }), crowdOf(many(30)));
    expect(lines.map(line => [line.amount, line.unit, line.cost])).toEqual([[90, 'bière 25 ou 33 cl', 90], [15, 'bouteille 75 cl', undefined], [26, 'bouteille 1,5 L', undefined]]);
  });

  it('remplace l\'alcool par du soft pour ceux qui n\'en boivent pas', () => {
    expect(crowdOf([guest(), guest({ drinks: 'none' }), guest({ drinks: 'big' }), guest({ drinks: 'small' })])).toMatchObject({ alcohol: 3, soft: 5 });
  });
});

describe('le reste et les foules', () => {
  it('compte par personne ou au total', () => {
    const items = record<ShoppingItem>([{ section: 'other', name: 'Gobelets', qty: 2, per: 'guest', price: 0.1 }, { section: 'other', name: 'Charbon', qty: 3 }]);
    const lines = otherLines(party({ shopping: { items } }), crowdOf(many(10)));
    expect(lines.map(line => line.amount)).toEqual([20, 3]);
    expect(totalOf(lines)).toBeCloseTo(2);
  });

  it('distingue les confirmés de tous les autres, prévus compris', () => {
    const { sure, all } = crowdsOf(party({ estimate: 12, guests: record([...many(5), ...many(3, { status: 'maybe' }), guest({ status: 'no' })]) }));
    expect([sure.heads, all.heads]).toEqual([5, 12]);
  });
});

describe('courses et budget', () => {
  const build = (price?: number, over: Partial<Party> = {}) => party({
    share: 30, guests: record([...many(30), ...many(10, { status: 'maybe' })]), chosen: { food: 'r' },
    options: { r: meal([cheese, { name: 'Pain', qty: 2, unit: 'piece', ...(price !== undefined && { price }) }]) }, ...over,
  });

  it('garde l\'estimation tant qu\'il manque un prix, puis la remplace sans l\'additionner', () => {
    expect(computeBudget(build()).scenarios.map(s => s.food)).toEqual([360, 480]);
    expect(computeBudget(build(1)).scenarios.map(s => s.food)).toEqual([94, 126]);
  });

  it('ajoute les boissons et le reste, qui ne sont comptés nulle part ailleurs', () => {
    const items = record<ShoppingItem>([drink({ name: 'Bière', kind: 'light', pack: 'can', price: 1 }), { section: 'other', name: 'Glaçons', qty: 5 }]);
    const budget = computeBudget(build(1, { shopping: { items } }));
    expect(budget.scenarios.map(s => [s.shopping, s.spent])).toEqual([[180, 274], [240, 366]]);
    expect(budget.unpriced).toEqual(['Glaçons']);
  });

  it('se passe de l\'estimation du repas si la recette est chiffrée', () => {
    const option = meal([cheese], { price: undefined });
    const budget = computeBudget(party({ estimate: 30, share: 10, options: { r: option }, chosen: { food: 'r' } }));
    expect(budget.unpriced).toEqual([]);
    expect(budget.scenarios[0]!.food).toBe(84);
    expect(foodFits(option, budget)).toBe('yes');
    expect(computeBudget(party({ estimate: 3, options: { r: { ...option, ingredients: undefined } }, chosen: { food: 'r' } })).unpriced).toEqual(['Raclette']);
  });
});
