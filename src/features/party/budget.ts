import { chosenOf, guestsOf, type Option, optionsOf, type Party } from './party';
import { type Crowd, crowdOf, crowdsOf, drinkLines, foodLines, otherLines, recipePriced, totalOf } from './shopping';

/** Le budget pour un nombre de personnes donné. */
export interface Scenario {
  heads: number; // personnes présentes, donc à nourrir
  crowd: Crowd;
  shares: number; // celles qui paient la part normale
  fixed: number; // somme des montants fixes
  place: number;
  extras: number;
  food: number;
  shopping: number; // boissons et reste des courses, la nourriture étant dans `food`
  spent: number;
  income?: number; // absent tant que la part n'est pas fixée
  left?: number;
  fairShare?: number; // part qui couvre tout juste les dépenses connues
}

export interface Budget {
  /** Du moins au plus de monde : les « oui » seuls, puis tous ceux qui pourraient venir. Vide si personne. */
  scenarios: Scenario[];
  foodChosen: boolean;
  /** Dépenses comptées mais sans prix : le calcul est incomplet. */
  unpriced: string[];
}

export const costOf = (option: Pick<Option, 'price' | 'per'>, heads: number) =>
  (option.price ?? 0) * (option.per === 'guest' ? heads : 1);

/** Prix du repas : celui des courses si la recette est chiffrée, sinon l'estimation. Jamais les deux. */
export const foodCost = (option: Option, crowd: Crowd) =>
  (recipePriced(option) ? totalOf(foodLines(option, crowd)) : costOf(option, crowd.heads));

export function computeBudget(party: Party): Budget {
  const sure = guestsOf(party, 'yes');
  const possible = guestsOf(party, 'yes', 'maybe');
  const { unnamed } = crowdsOf(party); // paient la part normale

  const place = chosenOf(party, 'place');
  const food = chosenOf(party, 'food');
  const extras = optionsOf(party, 'extra');

  const scenario = (guests: typeof sure, others: number): Scenario => {
    const crowd = crowdOf(guests, others);
    const { heads } = crowd;
    const shares = guests.filter(guest => guest.pay === 'share').length + others;
    const fixed = guests.reduce((sum, guest) => sum + (guest.pay === 'fixed' ? guest.amount ?? 0 : 0), 0);
    const costs = {
      place: place ? costOf(place, heads) : 0,
      extras: extras.reduce((sum, extra) => sum + costOf(extra, heads), 0),
      food: food ? foodCost(food, crowd) : 0,
      shopping: totalOf([...drinkLines(party, crowd), ...otherLines(party, crowd)]),
    };
    const spent = costs.place + costs.extras + costs.food + costs.shopping;
    const income = party.share === undefined ? undefined : shares * party.share + fixed;
    return {
      heads, crowd, shares, fixed, ...costs, spent, income,
      left: income === undefined ? undefined : income - spent,
      // Arrondi au centime supérieur, pour ne jamais finir à découvert.
      fairShare: shares ? Math.max(0, Math.ceil(((spent - fixed) / shares) * 100 - 1e-6) / 100) : undefined,
    };
  };

  const all = scenario(possible, unnamed);
  const low = scenario(sure, 0);
  const scenarios = all.heads === 0 ? [] : low.heads > 0 && low.heads < all.heads ? [low, all] : [all];

  return {
    scenarios,
    foodChosen: !!food,
    unpriced: [
      ...[place, food, ...extras].filter(option => option && option.price === undefined && !recipePriced(option)),
      ...Object.values(party.shopping?.items ?? {}).filter(item => item.price === undefined),
    ].map(item => item!.name),
  };
}

export type Fit = 'yes' | 'depends' | 'no';

/** Cette idée de repas rentre-t-elle dans ce qui reste, une fois tout le reste payé ? */
export function foodFits(option: Option, budget: Budget): Fit | undefined {
  if ((option.price === undefined && !recipePriced(option)) || !budget.scenarios.length || budget.scenarios[0]!.income === undefined) return undefined;
  const fits = budget.scenarios.map(s => foodCost(option, s.crowd) <= s.income! - s.place - s.extras - s.shopping + 1e-6);
  return fits.every(Boolean) ? 'yes' : fits.some(Boolean) ? 'depends' : 'no';
}

/** Argent attendu et reçu, sur les invités qui ont dit oui. */
export function collected(party: Party) {
  const guests = guestsOf(party, 'yes');
  const due = (list: typeof guests) =>
    list.reduce((sum, guest) => sum + (guest.pay === 'free' ? 0 : guest.pay === 'fixed' ? guest.amount ?? 0 : party.share ?? 0), 0);
  return { expected: due(guests), received: due(guests.filter(guest => guest.paid)) };
}
