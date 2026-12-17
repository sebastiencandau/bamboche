/** Les courses : combien acheter et pour combien, selon qui vient. */
import { chosenOf, type Guest, guestsOf, type Ingredient, type Option, type Party, type ShoppingItem, type Unit } from './party';

/** Ceux qu'il faut nourrir et abreuver, comptés en parts. */
export interface Crowd {
  heads: number;
  eaters: number;
  alcohol: number;
  soft: number;
}

export interface Line {
  id: string;
  name: string;
  amount: number; // à acheter, déjà arrondi au supérieur
  unit: string; // ce que désigne le prix : « kg », « bouteille 75 cl »…
  price?: number;
  cost?: number;
}

const EATS = { small: 0.75, normal: 1, big: 1.5 };
const DRINKS = { none: 0, small: 0.5, normal: 1, big: 1.5 };

export function crowdOf(guests: Guest[], unnamed = 0): Crowd {
  const sum = (weight: (guest: Guest) => number) => guests.reduce((total, guest) => total + weight(guest), unnamed);
  return {
    heads: guests.length + unnamed,
    eaters: sum(guest => EATS[guest.eats ?? 'normal']),
    alcohol: sum(guest => DRINKS[guest.drinks ?? 'normal']),
    // Ce qu'il ne boit pas en alcool, il le boit en soft.
    soft: sum(guest => (guest.drinks === 'none' ? 2 : 1)),
  };
}

// ── Quantités ────────────────────────────────────────────────────────────────

/** Les petites unités servent à écrire la recette, les grandes à acheter : personne ne connaît le prix d'un gramme. */
export const UNITS: Record<Unit, { label: string; buy: string; factor: number }> = {
  g: { label: 'g', buy: 'kg', factor: 0.001 },
  kg: { label: 'kg', buy: 'kg', factor: 1 },
  cl: { label: 'cl', buy: 'L', factor: 0.01 },
  l: { label: 'L', buy: 'L', factor: 1 },
  piece: { label: 'pièce', buy: 'pièce', factor: 1 },
  pack: { label: 'paquet', buy: 'paquet', factor: 1 },
};

/** Arrondi au supérieur, sans qu'une erreur de calcul flottant n'ajoute un paquet. */
const roundUp = (value: number, step = 1) => Math.max(0, Math.ceil(value / step - 1e-6)) / Math.round(1 / step);
const priced = (amount: number, price?: number) => (price === undefined ? {} : { price, cost: amount * price });

export const SERVES = 4;
export const ingredientsOf = (option?: Pick<Option, 'ingredients'>) =>
  Object.entries(option?.ingredients ?? {}).map(([id, ingredient]) => ({ ...ingredient, id }));

function buyFood({ qty, unit }: Ingredient, portions: number) {
  const { buy, factor } = UNITS[unit];
  const exact = qty * factor * portions;
  return buy === 'kg' || buy === 'L' ? roundUp(exact, exact < 1 ? 0.01 : 0.1) : roundUp(exact);
}

/** La recette, ramenée au nombre de mangeurs. */
export const foodLines = (option: Option | undefined, crowd: Crowd): Line[] =>
  ingredientsOf(option).map(ingredient => {
    const amount = buyFood(ingredient, crowd.eaters / (option!.serves ?? SERVES));
    return { id: ingredient.id, name: ingredient.name, amount, unit: UNITS[ingredient.unit].buy, ...priced(amount, ingredient.price) };
  });

// ── Boissons ─────────────────────────────────────────────────────────────────

export type DrinkKind = NonNullable<ShoppingItem['kind']>;
export const KINDS: Record<DrinkKind, string> = { soft: 'Soft', light: 'Alcool léger', strong: 'Alcool fort' };

/** Verres par contenant : 20 cl de soft, 25 à 33 cl de bière, 12 cl de vin, 4 cl d'alcool fort. */
export const PACKS: Record<DrinkKind, Record<string, { label: string; glasses: number }>> = {
  soft: { b150: { label: 'bouteille 1,5 L', glasses: 7 }, b100: { label: 'bouteille 1 L', glasses: 5 }, can: { label: 'canette', glasses: 1 } },
  light: { can: { label: 'bière 25 ou 33 cl', glasses: 1 }, b75: { label: 'bouteille 75 cl', glasses: 6 }, keg: { label: 'fût 5 L', glasses: 20 } },
  strong: { b70: { label: 'bouteille 70 cl', glasses: 17 }, b100: { label: 'bouteille 1 L', glasses: 25 } },
};

export const HOURS = 6;
const PER_HOUR = 1; // repère courant des traiteurs : un verre d'alcool par heure, et autant de soft

const itemsOf = (party: Party, section: ShoppingItem['section']) =>
  Object.entries(party.shopping?.items ?? {}).map(([id, item]) => ({ ...item, id })).filter(item => item.section === section);
export const drinksOf = (party: Party) => itemsOf(party, 'drink');
export const othersOf = (party: Party) => itemsOf(party, 'other');

/** Verres par personne de chaque boisson. Ce qui n'est pas fixé à la main se partage le reste de la soirée. */
export function glassesOf(party: Party): Record<string, number> {
  const all = (party.shopping?.hours ?? HOURS) * PER_HOUR;
  const drinks = drinksOf(party);
  return Object.fromEntries([true, false].flatMap(soft => {
    const pool = drinks.filter(drink => (drink.kind === 'soft') === soft);
    const open = pool.filter(drink => drink.glasses === undefined).length;
    const left = Math.max(0, all - pool.reduce((sum, drink) => sum + (drink.glasses ?? 0), 0));
    return pool.map(drink => [drink.id, drink.glasses ?? Math.round((left / open) * 10) / 10]);
  }));
}

export function drinkLines(party: Party, crowd: Crowd): Line[] {
  const glasses = glassesOf(party);
  return drinksOf(party).map(({ id, name, kind = 'soft', pack = '', price }) => {
    const format = PACKS[kind][pack] ?? Object.values(PACKS[kind])[0]!;
    const amount = roundUp((glasses[id]! * (kind === 'soft' ? crowd.soft : crowd.alcohol)) / format.glasses);
    return { id, name, amount, unit: format.label, ...priced(amount, price) };
  });
}

export const otherLines = (party: Party, crowd: Crowd): Line[] =>
  othersOf(party).map(({ id, name, qty = 1, per, price }) => {
    const amount = roundUp(qty * (per === 'guest' ? crowd.heads : 1));
    return { id, name, amount, unit: 'pièce', ...priced(amount, price) };
  });

// ── Total ────────────────────────────────────────────────────────────────────

export const totalOf = (lines: Line[]) => lines.reduce((sum, line) => sum + (line.cost ?? 0), 0);

/** Une recette entièrement chiffrée remplace l'estimation du repas. Incomplète, elle la laisserait croire moins chère. */
export function recipePriced(option: Option | undefined) {
  const ingredients = ingredientsOf(option);
  return ingredients.length > 0 && ingredients.every(ingredient => ingredient.price !== undefined);
}

/** Foule de la liste de courses : ceux qui ont dit oui, ou tous ceux qui pourraient venir. */
export function crowdsOf(party: Party) {
  const possible = guestsOf(party, 'yes', 'maybe');
  // Les personnes prévues mais pas encore nommées mangent et boivent normalement.
  const unnamed = Math.max(0, (party.estimate ?? 0) - possible.length);
  return { sure: crowdOf(guestsOf(party, 'yes')), all: crowdOf(possible, unnamed), unnamed };
}

export function listOf(party: Party, crowd: Crowd) {
  return { food: foodLines(chosenOf(party, 'food'), crowd), drinks: drinkLines(party, crowd), others: otherLines(party, crowd) };
}
