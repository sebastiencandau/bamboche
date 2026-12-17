import { type Budget, collected } from './budget';
import { countdown, longDate, money, moneyRange, plural } from './format';
import { budgetHeadline } from './headline';
import { chosenOf, daysUntil, guestsOf, optionsOf, type Party, type Votable } from './party';
import { crowdsOf, listOf, recipePriced, totalOf } from './shopping';

export type Section = 'when' | 'place' | 'guests' | 'budget' | 'food' | 'shopping' | 'extras';
export type PollState = 'open' | 'closed' | undefined;
export type PollStates = Record<Votable, PollState>;

export interface Tile {
  section: Section;
  title: string;
  state: 'empty' | 'started' | 'done';
  summary: string;
  detail?: string;
}

export interface Step {
  section: Section;
  text: string;
}

const STAGES = { idea: 'à confirmer', quote: 'devis reçu', confirmed: 'confirmé' };

function optionTile(party: Party, category: Votable, title: string, invite: string, poll: PollState): Tile {
  const options = optionsOf(party, category);
  const chosen = chosenOf(party, category);
  const section = category;
  if (chosen) {
    const price = recipePriced(chosen) ? 'courses chiffrées' : chosen.price === undefined ? 'prix inconnu' : money(chosen.price) + (chosen.per === 'guest' ? ' par personne' : '');
    return { section, title, state: chosen.stage === 'confirmed' ? 'done' : 'started', summary: chosen.name, detail: `${STAGES[chosen.stage]}, ${price}` };
  }
  if (!options.length) return { section, title, state: 'empty', summary: invite };
  return {
    section, title, state: 'started', summary: plural(options.length, 'piste'),
    detail: poll === 'open' ? 'vote en cours' : poll === 'closed' ? 'vote terminé, à toi de trancher' : 'rien de retenu',
  };
}

function shoppingTile(party: Party): Tile {
  const { sure, all } = crowdsOf(party);
  const lines = Object.values(listOf(party, all)).flat();
  const base = { section: 'shopping', title: 'Courses' } as const;
  if (!lines.length) return { ...base, state: 'empty', summary: 'Ingrédients, boissons, gobelets…' };
  const missing = lines.filter(line => line.price === undefined).length;
  const totals = [sure, all].filter(crowd => crowd.heads).map(crowd => totalOf(Object.values(listOf(party, crowd)).flat()));
  return {
    ...base, state: missing ? 'started' : 'done', summary: plural(lines.length, 'article'),
    detail: missing ? `${plural(missing, 'prix', 'prix')} à trouver` : totals.length ? moneyRange(totals) : undefined,
  };
}

/** Les cases de la fête, vides au départ. */
export function tilesOf(party: Party, budget: Budget, polls: PollStates, today = new Date()): Tile[] {
  const yes = guestsOf(party, 'yes').length;
  const maybe = guestsOf(party, 'maybe').length;
  const headline = budgetHeadline(budget);
  const extras = optionsOf(party, 'extra');
  const settled = !!chosenOf(party, 'place') && budget.foodChosen && !budget.unpriced.length && party.share !== undefined;

  return [
    party.date
      ? { section: 'when', title: 'Quand', state: 'done', summary: longDate(party.date), detail: countdown(daysUntil(party.date, today)) }
      : { section: 'when', title: 'Quand', state: 'empty', summary: 'Choisis une date' },
    optionTile(party, 'place', 'Lieu', 'Ajoute un lieu, même une simple idée', polls.place),
    yes + maybe
      ? {
          section: 'guests', title: 'Invités', state: maybe || (party.estimate ?? 0) > yes ? 'started' : 'done',
          summary: plural(yes, 'présent'),
          detail: [maybe && `${maybe} peut-être`, (party.estimate ?? 0) > yes + maybe && `${party.estimate} prévus`].filter(Boolean).join(', ') || 'liste bouclée',
        }
      : party.estimate
        ? { section: 'guests', title: 'Invités', state: 'started', summary: `Environ ${party.estimate}`, detail: 'aucun nom pour le moment' }
        : { section: 'guests', title: 'Invités', state: 'empty', summary: 'Vous serez combien ?' },
    optionTile(party, 'food', 'Repas', 'Note tes premières idées', polls.food),
    shoppingTile(party),
    {
      section: 'budget', title: 'Budget',
      state: party.share === undefined ? (headline.value ? 'started' : 'empty') : settled && !headline.alert ? 'done' : 'started',
      summary: headline.value ?? 'Combien par personne ?',
      detail: headline.value && headline.text,
    },
    {
      section: 'extras', title: 'Extras', state: extras.length ? 'started' : 'empty',
      summary: extras.length ? plural(extras.length, 'dépense') : 'Sono, déco, ménage…',
      detail: extras.length ? extras.map(extra => extra.name).join(', ') : undefined,
    },
  ];
}

/** Ce qu'il reste à faire, du plus utile au moins urgent. Rien n'oblige à suivre l'ordre. */
export function nextSteps(party: Party, budget: Budget, polls: PollStates): Step[] {
  const steps: Step[] = [];
  const add = (condition: unknown, section: Section, text: string) => condition && steps.push({ section, text });

  const place = chosenOf(party, 'place');
  const food = chosenOf(party, 'food');
  const places = optionsOf(party, 'place');
  const foods = optionsOf(party, 'food');
  const named = guestsOf(party, 'yes', 'maybe');
  const maybes = guestsOf(party, 'maybe');
  const { expected, received } = collected(party);

  const decide = (category: Votable, count: number, what: string) => {
    if (polls[category] === 'closed') return add(true, category, `Le vote est terminé : retiens ${what} gagnant.`);
    if (polls[category] === 'open') return add(true, category, `Le vote est en cours : relance ceux qui n'ont pas voté, puis clos-le.`);
    add(count > 1, category, `Tu as ${count} pistes pour ${what} : compare-les, ou fais voter les invités.`);
    add(count === 1, category, `Tu n'as qu'une piste pour ${what} : retiens-la, ou ajoutes-en d'autres.`);
  };

  add(!named.length && !party.estimate, 'guests', 'Indique combien vous serez, même à peu près.');
  add(!party.date, 'when', 'Choisis une date.');
  add(!places.length, 'place', 'Ajoute un premier lieu, même si ce n\'est qu\'une idée.');
  if (places.length && !place) decide('place', places.length, 'le lieu');
  add(place?.stage === 'quote', 'place', `Tu as le devis de « ${place?.name} » : confirme avant que ce soit pris.`);
  add(place?.stage === 'idea', 'place', `Demande un devis pour « ${place?.name} ».`);
  add(party.share === undefined, 'budget', 'Fixe la part de chacun.');
  add(budgetHeadline(budget).alert, 'budget', 'Ton budget ne passe pas : ajuste la part ou les dépenses.');
  add(budget.unpriced.length, 'budget', `Il manque un prix : ${budget.unpriced.join(', ')}.`);
  add(!named.length && party.estimate, 'guests', 'Ajoute les noms des invités.');
  add(!foods.length, 'food', 'Note deux ou trois idées de repas.');
  if (foods.length && !food) decide('food', foods.length, 'le repas');
  add(food && food.stage !== 'confirmed', 'food', `Confirme le repas : « ${food?.name} ».`);
  add(maybes.length, 'guests', `Relance les indécis : ${maybes.map(guest => guest.name).join(', ')}.`);
  add(expected > received && place?.stage === 'confirmed', 'guests', `Il reste ${money(expected - received)} à récupérer.`);
  return steps;
}
