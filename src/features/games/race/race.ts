/**
 * Les règles du PMU. Aucune dépendance à Vue ni à Firebase.
 *
 * Chacun mise des pénalités sur un cheval, puis l'aide pendant les sprints. La place du cheval décide
 * qui en donne et qui en prend. Une course = trois sprints, et une étape de jeu entre chacun.
 */
import type { GameRules, Moves, Player, Unit } from '../common';
import {
  BACK_MS, type Course, gapAt, homeMs, type Knot, MAX_GAP, READY_MS, SETTLE_MS, SPRINT_MS,
} from './track';

export interface Settings {
  races: number;
  max: number; // mise maximale
  unit: Unit;
}

export interface Bet {
  horse: number;
  stake: number;
}

export interface Gift {
  from: string;
  to: string;
  count: number;
}

type Phase = 'bet' | 'race' | 'give' | 'tally' | 'final';
type Tally = Record<string, number>;

export interface Game {
  step: number;
  phase: Phase;
  endsAt?: number;
  settings: Settings;
  players: Player[];
  round: number;
  done: number; // combien ont répondu à l'écran en cours
  bets: Record<string, Bet>;
  startsAt: number;
  course: Course;
  order: number[]; // chevaux dans l'ordre d'arrivée, une fois la course finie
  gifts: Gift[];
  drinks: Tally; // pénalités de la course
  total: Tally;
  worst: Tally; // plus grosse pénalité en une course
  given: Tally;
  skill: Tally; // points gagnés aux sprints
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 20;
export const HORSES = 5;

/** Ce que vaut chaque place, en nombre de fois la mise : positif on donne, négatif on prend. */
export const PAYOUT = [2, 1, 0, -1, -2];
/** Plafond par joueur et par course, cadeaux compris. */
export const capOf = ({ max }: Settings) => max * 3;

const SPRINTS = 3;
const COUNTDOWN_MS = 4500;
const CRUISE_MS = 5500; // galop entre la fin des effets d'un sprint et l'annonce du suivant
const HOME_MS = 6500;
const RESULT_MS = 2100; // le temps de lire la moyenne de son écurie avant de revenir sur la piste
const SCORES_MS = 350; // en plus de la marge de `useHost`, pour les scores en retard
const PARTY_MS = 2800;

// Réglés en simulant 3 000 courses par niveau : taper à fond fait gagner 55 % du temps, suivre le peloton 20 %, traîner 5 %.
const GAIN = 2; // distance gagnée par point au-dessus du peloton
const KEEP = 0.6; // part de l'avance conservée jusqu'au sprint suivant : rien n'est joué avant la fin
const JOSTLE = 65; // hasard entre deux sprints

const zeros = (players: Player[]): Tally => Object.fromEntries(players.map(player => [player.id, 0]));
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const between = (low: number, high: number, random: () => number) => low + random() * (high - low);

export const ridersOf = (bets: Record<string, Bet>, horse: number) => Object.keys(bets).filter(id => bets[id]!.horse === horse);

export function deal(settings: Settings, players: Player[]): Game {
  return {
    step: 1, phase: 'bet', settings, players, round: 1, done: 0, bets: {},
    startsAt: 0, course: { gaps: [], sprints: [] }, order: [], gifts: [], drinks: {},
    total: zeros(players), worst: zeros(players), given: zeros(players), skill: zeros(players),
  };
}

export function advance(game: Game, moves: Moves, now: number, force = false, random = Math.random): Game {
  switch (game.phase) {
    case 'bet': {
      const bets = Object.fromEntries(game.players.flatMap(({ id }) => {
        const bet = parseBet(moves[id], game.settings);
        return bet ? [[id, bet]] : [];
      }));
      const done = Object.keys(bets).length;
      if (done && (force || done === game.players.length)) return start({ ...game, bets }, now, random);
      return done === game.done ? game : { ...game, done };
    }
    case 'race': {
      if (game.course.finishAt !== undefined) return now >= game.endsAt! ? arrive(game) : game;
      const all = Object.keys(game.bets).every(id => moves[id] !== undefined);
      return all || now >= game.endsAt! ? judge(game, moves, now, random) : game;
    }
    case 'give': {
      const givers = Object.keys(budgets(game));
      const done = givers.filter(id => moves[id] !== undefined).length;
      if (force || done === givers.length) return settle(game, givers.flatMap(id => parseGifts(game, id, moves[id])));
      return done === game.done ? game : { ...game, done };
    }
    case 'tally':
      if (!force) return game;
      if (game.round >= game.settings.races) return end(game);
      return { ...game, phase: 'bet', step: game.step + 1, round: game.round + 1, done: 0, bets: {}, order: [], gifts: [], drinks: {} };
    default:
      return game;
  }
}

export function parseBet(move: string | undefined, { max }: Settings): Bet | undefined {
  const [horse, stake] = (move ?? '').split(':').map(Number);
  const valid = Number.isInteger(horse) && Number.isInteger(stake) && horse! >= 0 && horse! < HORSES && stake! >= 1 && stake! <= max;
  return valid ? { horse: horse!, stake: stake! } : undefined;
}

function start(game: Game, now: number, random: () => number): Game {
  const flat: Knot[][] = Array.from({ length: HORSES }, () => [[0, 0]]);
  return ride({ ...game, phase: 'race', done: 0, startsAt: now + COUNTDOWN_MS, course: { gaps: flat, sprints: [] } }, 0, flat.map(() => 0), random);
}

/** Note chaque cheval sur la moyenne de ses parieurs, puis lance la suite de la course. */
function judge(game: Game, moves: Moves, now: number, random: () => number): Game {
  const sprint = game.course.sprints.at(-1)!;
  const scores = Object.fromEntries(Object.keys(game.bets).flatMap(id => {
    const score = Number(moves[id]);
    return moves[id] !== undefined && score >= 0 && score <= 100 ? [[id, Math.round(score)]] : [];
  }));
  const horses = Array.from({ length: HORSES }, (_, horse) => {
    const riders = ridersOf(game.bets, horse);
    // Personne n'a pu jouer, par exemple après une coupure de l'hôte : le sort décide pour tout le monde.
    if (!riders.length || !Object.keys(scores).length) return Math.round(between(40, 85, random));
    // Un téléphone en veille ne pénalise pas son écurie, sauf si personne n'a joué.
    const present = riders.filter(id => scores[id] !== undefined);
    return present.length ? Math.round(average(present.map(id => scores[id]!))) : 0;
  });

  const appliedAt = Math.round(Math.max(now - game.startsAt, sprint.at + SPRINT_MS) + RESULT_MS + BACK_MS);
  // L'effet est celui du sprint et rien d'autre : qui a fait mieux que le peloton avance, qui a fait moins bien recule.
  const usual = average(horses);
  const goals = game.course.gaps.map((knots, horse) => gapAt(knots, appliedAt) + (horses[horse]! - usual) * GAIN);
  const sprints = [...game.course.sprints.slice(0, -1), { ...sprint, scores, horses, appliedAt }];
  const skill = { ...game.skill };
  for (const [id, score] of Object.entries(scores)) skill[id]! += score;
  return ride({ ...game, skill, course: { ...game.course, sprints } }, appliedAt, goals, random);
}

const clamp = (gap: number) => Math.max(-MAX_GAP, Math.min(MAX_GAP, gap));

/** Trace le tronçon suivant : les écarts du sprint se creusent, puis les chevaux se chamaillent jusqu'au prochain. */
function ride(game: Game, from: number, goals: number[], random: () => number): Game {
  const last = game.course.sprints.length === SPRINTS;
  const settled = from + SETTLE_MS;
  // Les écarts ne bougent plus à la fin du tronçon : rien ne se passe pendant que le sprint cache la piste.
  const still = settled + (last ? HOME_MS : CRUISE_MS);

  let gaps = game.course.gaps.map((knots, horse): Knot[] => {
    const reached = clamp(goals[horse]!);
    const middle = clamp(reached * KEEP + between(-JOSTLE, JOSTLE, random));
    const final = clamp(middle + between(-JOSTLE, JOSTLE, random));
    return [...knots.slice(-2), [from, gapAt(knots, from)], [settled, reached], [(settled + still) / 2, middle], [still, final]];
  });
  if (last) gaps = untie(gaps);
  gaps = gaps.map(knots => knots.map(([time, gap]) => [Math.round(time), Math.round(gap)]));

  const course: Course = { ...game.course, gaps };
  if (!last) {
    const at = Math.round(still + READY_MS);
    course.sprints = [...course.sprints, { at }];
    return { ...game, step: game.step + 1, course, endsAt: game.startsAt + at + SPRINT_MS + SCORES_MS };
  }
  course.finishAt = Math.round(still);
  return { ...game, step: game.step + 1, course, endsAt: game.startsAt + course.finishAt + homeMs(course) + PARTY_MS };
}

/** Deux chevaux ne finissent jamais à égalité. */
function untie(gaps: Knot[][]): Knot[][] {
  const ranked = gaps.map((knots, horse) => ({ horse, gap: knots.at(-1)![1] })).sort((a, b) => a.gap - b.gap);
  ranked.forEach((entry, i) => { if (i) entry.gap = Math.max(entry.gap, ranked[i - 1]!.gap + 6); });
  return gaps.map((knots, horse) => [...knots.slice(0, -1), [knots.at(-1)![0], ranked.find(entry => entry.horse === horse)!.gap]]);
}

function arrive(game: Game): Game {
  const order = game.course.gaps.map((_, horse) => horse)
    .sort((a, b) => game.course.gaps[b]!.at(-1)![1] - game.course.gaps[a]!.at(-1)![1]);
  const next: Game = { ...game, phase: 'give', step: game.step + 1, endsAt: undefined, done: 0, order };
  return Object.keys(budgets(next)).length ? next : settle(next, []);
}

/** On ne donne rien à sa propre écurie, sinon tout le monde s'arrange. */
export const targetsOf = ({ players, bets }: Pick<Game, 'players' | 'bets'>, giver: string) =>
  players.filter(({ id }) => bets[id]?.horse !== bets[giver]?.horse);

/** Combien chacun peut distribuer. Ne cite que ceux qui ont quelqu'un à viser. */
export function budgets(game: Pick<Game, 'players' | 'bets' | 'order'>): Tally {
  return Object.fromEntries(Object.entries(game.bets).flatMap(([id, { horse, stake }]) => {
    const count = PAYOUT[game.order.indexOf(horse)]! * stake;
    return count > 0 && targetsOf(game, id).length ? [[id, count]] : [];
  }));
}

/** Coup reçu : « joueur:3,autre:1 ». Tout ce qui dépasse le budget est ignoré. */
function parseGifts(game: Game, from: string, move = ''): Gift[] {
  const allowed = new Set(targetsOf(game, from).map(player => player.id));
  let left = budgets(game)[from]!;
  return move.split(',').flatMap(part => {
    const [to, amount] = part.split(':');
    const count = Math.min(left, Math.floor(Number(amount)));
    if (!to || !allowed.has(to) || !(count > 0)) return [];
    left -= count;
    return [{ from, to, count }];
  });
}

/** Ce que le cheval de chacun lui coûte, avant les cadeaux. */
export function owed({ bets, order }: Pick<Game, 'bets' | 'order'>): Tally {
  const stray = !ridersOf(bets, order[0]!).length; // personne n'avait misé sur le gagnant : tournée générale
  return Object.fromEntries(Object.entries(bets).map(([id, { horse, stake }]) =>
    [id, Math.max(0, -PAYOUT[order.indexOf(horse)]! * stake) + (stray ? 1 : 0)]));
}

function settle(game: Game, gifts: Gift[]): Game {
  const own = owed(game);
  const cap = capOf(game.settings);
  const drinks = Object.fromEntries(game.players.map(({ id }) =>
    [id, Math.min(cap, (own[id] ?? 0) + gifts.reduce((sum, gift) => sum + (gift.to === id ? gift.count : 0), 0))]));
  const each = (score: (id: string) => number) => Object.fromEntries(game.players.map(({ id }) => [id, score(id)]));
  return {
    ...game, phase: 'tally', step: game.step + 1, endsAt: undefined, done: 0, gifts, drinks,
    total: each(id => game.total[id]! + drinks[id]!),
    worst: each(id => Math.max(game.worst[id]!, drinks[id]!)),
    given: each(id => game.given[id]! + gifts.reduce((sum, gift) => sum + (gift.from === id ? gift.count : 0), 0)),
  };
}

export const end = (game: Game): Game => ({ ...game, phase: 'final', step: game.step + 1, endsAt: undefined });

/** Tout est public. Les paris ne sont connus de la table qu'au départ. */
export interface View extends Game {
  final?: { winners: string[]; unlucky: string[]; generous: string[]; jockeys: string[] };
}

export function viewOf(game: Game): View {
  if (game.phase !== 'final') return game;
  const ids = game.players.map(player => player.id);
  const most = (tally: Tally) => {
    const best = Math.max(...ids.map(id => tally[id]!));
    return best ? ids.filter(id => tally[id] === best) : [];
  };
  const least = Math.min(...ids.map(id => game.total[id]!));
  return {
    ...game,
    final: { winners: ids.filter(id => game.total[id] === least), unlucky: most(game.worst), generous: most(game.given), jockeys: most(game.skill) },
  };
}

export const race: GameRules<Game, Settings> = { deal, advance, viewOf, end };
