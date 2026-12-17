import { expect, it } from 'vitest';
import { computeBudget } from './budget';
import type { Party } from './party';
import { nextSteps, type PollStates, tilesOf } from './steps';

const none: PollStates = { place: undefined, food: undefined };
const base: Party = { id: 'p', owner: 'o', name: 'Anniv', createdAt: 0 };
const states = (party: Party, polls = none) => tilesOf(party, computeBudget(party), polls, new Date(2026, 11, 15)).map(t => t.state);
const first = (party: Party, polls = none) => nextSteps(party, computeBudget(party), polls)[0]?.text;

it('part de zéro avec des cases vides', () => {
  expect(new Set(states(base))).toEqual(new Set(['empty']));
  expect(first(base)).toContain('combien vous serez');
});

it('suit la fête étape par étape', () => {
  const party: Party = { ...base, estimate: 20 };
  expect(first(party)).toContain('date');
  party.date = '2027-01-09';
  expect(first(party)).toContain('premier lieu');
  party.options = { g: { category: 'place', name: 'Gîte', stage: 'quote', per: 'total', price: 300 } };
  party.chosen = { place: 'g' };
  expect(first(party)).toContain('devis de « Gîte »');
  party.options.g!.stage = 'confirmed';
  expect(first(party)).toContain('part de chacun');
  party.share = 30;
  expect(first(party)).toContain('noms');
  party.guests = { a: { name: 'Léa', status: 'yes', pay: 'share', paid: true } };
  delete party.estimate;
  party.share = 400;
  expect(first(party)).toContain('idées de repas');
  party.options.r = { category: 'food', name: 'Raclette', stage: 'idea', per: 'guest', price: 12 };
  party.options.t = { category: 'food', name: 'Tacos', stage: 'idea', per: 'guest', price: 10 };
  expect(first(party)).toContain('fais voter');
  expect(first(party, { ...none, food: 'open' })).toContain('en cours');
  expect(first(party, { ...none, food: 'closed' })).toContain('terminé');
  party.options.r.stage = 'confirmed';
  party.chosen.food = 'r';
  expect(nextSteps(party, computeBudget(party), none)).toEqual([]);
  expect(states(party)).toEqual(['done', 'done', 'done', 'done', 'empty', 'done', 'empty']); // courses et extras sont facultatifs
});

it('affiche le compte à rebours', () => {
  const tile = tilesOf({ ...base, date: '2027-01-09' }, computeBudget(base), none, new Date(2026, 11, 15, 23, 50))[0]!;
  expect(tile.summary).toBe('samedi 9 janvier 2027');
  expect(tile.detail).toBe('dans 25 jours');
});
