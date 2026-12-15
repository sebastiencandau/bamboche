import type { Budget } from './budget';
import { money, moneyRange } from './format';

export interface Headline {
  value?: string;
  text: string;
  alert?: boolean;
}

/** La phrase qui résume le budget, selon ce qu'on sait déjà. */
export function budgetHeadline({ scenarios, foodChosen }: Budget): Headline {
  if (!scenarios.length) return { text: 'Indique combien vous serez pour lancer les calculs.' };

  if (scenarios[0]!.left === undefined) {
    const shares = scenarios.flatMap(s => s.fairShare ?? []);
    return shares.length && Math.max(...shares) > 0
      ? { value: moneyRange(shares), text: 'par personne pour couvrir les dépenses connues' }
      : { text: 'Fixe une part par personne pour voir ce que tu peux dépenser.' };
  }

  const lefts = scenarios.map(s => s.left!);
  const worst = Math.min(...lefts);
  if (worst < 0) {
    return Math.max(...lefts) < 0
      ? { value: moneyRange(lefts.map(left => -left)), text: 'manquent pour couvrir les dépenses', alert: true }
      : { value: money(-worst), text: 'manqueraient dans le pire des cas, selon qui vient', alert: true };
  }
  return foodChosen
    ? { value: moneyRange(lefts), text: 'de marge une fois tout payé' }
    : { value: moneyRange(scenarios.map(s => s.left! / s.heads)), text: 'par personne pour le repas' };
}
