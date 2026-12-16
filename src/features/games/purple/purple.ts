/**
 * Les règles du Purple. Aucune dépendance à Vue ni à Firebase.
 *
 * À son tour, un joueur annonce la suite. Juste : les cartes rejoignent le tas. Faux : il prend
 * autant de pénalités que de cartes au tas, qui repart à zéro, et il recommence.
 */
import { isRed, newDeck, shuffle, valueOf } from '../cards';
import type { GameRules, Moves, Player, Unit } from '../common';

export type Mode = 'hard' | 'medium' | 'easy';
export type Guess = 'red' | 'black' | 'purple' | 'plus' | 'minus' | 'inter' | 'exter';

export interface Settings {
  mode: Mode;
  goal: number; // cartes à poser avant de pouvoir passer la main
  next: 'order' | 'pick'; // le suivant : dans l'ordre, ou choisi par celui qui finit
  rounds: number; // tours par joueur
  cap: number; // pénalité maximale d'un coup, 0 = sans limite
  unit: Unit;
}

type Phase = 'bet' | 'reveal' | 'final';
type Tally = Record<string, number>;

export interface Game {
  step: number;
  phase: Phase;
  settings: Settings;
  players: Player[];
  deck: number[];
  pile: number[];
  current: string;
  laid: number; // cartes posées sans erreur depuis le début du tour
  guess?: Guess;
  drawn: number[]; // cartes retournées pour l'annonce en cours
  basis: number[]; // dernières cartes du tas au moment de l'annonce, pour la rappeler même si le tas est parti
  won: boolean;
  fine: number; // pénalité de l'annonce en cours
  endsAt?: number;
  turns: Tally;
  total: Tally;
  worst: Tally; // plus gros tas pris d'un coup
  streak: Tally; // plus longue série de cartes
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;

// Le temps du suspense et de la bonne nouvelle. Une erreur, elle, attend que le joueur ait bu.
const WON_MS = { one: 2600, two: 3800 };

const GUESSES: Record<Mode, Guess[]> = {
  hard: ['red', 'black', 'purple'],
  medium: ['red', 'black', 'purple', 'inter', 'exter'],
  easy: ['red', 'black', 'purple', 'plus', 'minus', 'inter', 'exter'],
};

/** Les deux dernières cartes du tas, de la plus petite à la plus grande. */
export function bounds(pile: number[]): [number, number] | undefined {
  if (pile.length < 2) return undefined;
  const [a, b] = pile.slice(-2).map(valueOf) as [number, number];
  return a < b ? [a, b] : [b, a];
}

/** Les annonces du mode, en signalant celles qui n'ont aucune chance (ou pas encore de carte de référence). */
export function guessesFor(mode: Mode, pile: number[]): { guess: Guess; possible: boolean }[] {
  const last = pile.length ? valueOf(pile.at(-1)!) : undefined;
  const pair = bounds(pile);
  const possible: Record<Guess, boolean> = {
    red: true, black: true, purple: true,
    plus: last !== undefined && last < 12,
    minus: last !== undefined && last > 0,
    inter: !!pair && pair[1] - pair[0] > 1,
    exter: !!pair && (pair[0] > 0 || pair[1] < 12),
  };
  return GUESSES[mode].map(guess => ({ guess, possible: possible[guess] }));
}

/** L'annonce est-elle juste ? Une valeur égale à la carte de référence est toujours perdue. */
export function isRight(guess: Guess, drawn: number[], pile: number[]) {
  const value = valueOf(drawn[0]!);
  const last = valueOf(pile.at(-1) ?? 0);
  const [low, high] = bounds(pile) ?? [0, 0];
  switch (guess) {
    case 'red': return isRed(drawn[0]!);
    case 'black': return !isRed(drawn[0]!);
    case 'purple': return isRed(drawn[0]!) !== isRed(drawn[1]!);
    case 'plus': return value > last;
    case 'minus': return value < last;
    case 'inter': return value > low && value < high;
    case 'exter': return value < low || value > high;
  }
}

// Gorgées prises en moyenne sur un tour par un joueur qui choisit bien, selon les cartes à poser (de 2 à 6).
// Mesuré en simulant 2 000 tours par réglage, avec un plafond de 10.
const COST: Record<Mode, number[]> = {
  hard: [4, 11, 11, 26, 26],
  medium: [4, 8, 11, 17, 25],
  easy: [4, 6, 10, 13, 19],
};

/** Ordre de grandeur pour la partie entière, par joueur. */
export const usualCost = ({ mode, goal, rounds }: Settings) => COST[mode][goal - 2]! * rounds;

const zeros = (players: Player[]): Tally => Object.fromEntries(players.map(player => [player.id, 0]));
const raise = (tally: Tally, id: string, score: number): Tally => ({ ...tally, [id]: Math.max(tally[id]!, score) });

export function deal(settings: Settings, players: Player[], _now: number, random = Math.random): Game {
  return {
    step: 1, phase: 'bet', settings, players,
    deck: newDeck(1, random), pile: [], drawn: [], basis: [],
    current: players[Math.floor(random() * players.length)]!.id,
    laid: 0, won: false, fine: 0,
    turns: zeros(players), total: zeros(players), worst: zeros(players), streak: zeros(players),
  };
}

/** Ceux à qui la main peut revenir : il leur reste des tours, et on ne rejoue pas s'il y a quelqu'un d'autre. */
export function candidates({ players, turns, settings, current }: Pick<Game, 'players' | 'turns' | 'settings' | 'current'>): string[] {
  const waiting = players.filter(player => turns[player.id]! < settings.rounds).map(player => player.id);
  const others = waiting.filter(id => id !== current);
  return others.length ? others : waiting;
}

export function advance(game: Game, moves: Moves, now: number, force = false, random = Math.random): Game {
  const move = moves[game.current];

  if (game.phase === 'bet') {
    if (force) return pass(game);
    if (!move) return game;
    const [action, chosen] = move.split(':');
    if (action === 'pass') return game.laid >= game.settings.goal ? pass(game, chosen) : game;
    const allowed = guessesFor(game.settings.mode, game.pile).find(({ guess }) => guess === action);
    return allowed?.possible ? play(game, allowed.guess, now, random) : game;
  }

  if (game.phase === 'reveal') {
    const ready = force || (game.won ? now >= game.endsAt! : !!move);
    return ready ? { ...game, phase: 'bet', step: game.step + 1, endsAt: undefined, guess: undefined, drawn: [], fine: 0 } : game;
  }

  return game;
}

/** Retourne les cartes de l'annonce et en tire les conséquences. */
function play(game: Game, guess: Guess, now: number, random: () => number): Game {
  const count = guess === 'purple' ? 2 : 1;
  let { deck } = game;
  if (deck.length < count) {
    // Paquet épuisé : on remélange tout sauf le tas et les cartes qui restent.
    const used = new Set([...deck, ...game.pile]);
    const rest = newDeck(1, random).filter(card => !used.has(card));
    deck = [...deck, ...(rest.length >= count ? shuffle(rest, random) : newDeck(1, random))];
  }
  const drawn = deck.slice(0, count);
  const won = isRight(guess, drawn, game.pile);
  const pile = [...game.pile, ...drawn];
  const next: Game = { ...game, phase: 'reveal', step: game.step + 1, deck: deck.slice(count), guess, drawn, won, basis: game.pile.slice(-2) };

  if (won) {
    const laid = game.laid + count;
    return { ...next, pile, laid, streak: raise(game.streak, game.current, laid), endsAt: now + (count === 2 ? WON_MS.two : WON_MS.one) };
  }
  const fine = game.settings.cap ? Math.min(pile.length, game.settings.cap) : pile.length;
  return {
    ...next, pile: [], laid: 0, fine,
    total: { ...game.total, [game.current]: game.total[game.current]! + fine },
    worst: raise(game.worst, game.current, fine),
  };
}

/** Donne la main au suivant, qui hérite du tas. Le moins servi passe d'abord, puis l'ordre de la table. */
function pass(game: Game, chosen?: string): Game {
  const turns = { ...game.turns, [game.current]: game.turns[game.current]! + 1 };
  const open = candidates({ ...game, turns });
  if (!open.length) return end({ ...game, turns });

  const seat = game.players.findIndex(player => player.id === game.current);
  const fewest = Math.min(...open.map(id => turns[id]!));
  const around = [...game.players.slice(seat + 1), ...game.players.slice(0, seat + 1)].map(player => player.id);
  const inOrder = around.find(id => open.includes(id) && turns[id] === fewest)!;
  const current = game.settings.next === 'pick' && chosen && open.includes(chosen) ? chosen : inOrder;
  return { ...game, phase: 'bet', step: game.step + 1, turns, current, laid: 0 };
}

export const end = (game: Game): Game =>
  ({ ...game, phase: 'final', step: game.step + 1, endsAt: undefined, guess: undefined, drawn: [], fine: 0 });

/** Tout est public au Purple, sauf les cartes encore à venir. */
export interface View extends Omit<Game, 'deck'> {
  next: string[]; // à qui la main peut passer ensuite
  final?: { winners: string[]; unlucky: string[]; brave: string[] };
}

export function viewOf({ deck: _hidden, ...game }: Game): View {
  const turns = { ...game.turns, [game.current]: game.turns[game.current]! + 1 };
  return { ...game, next: candidates({ ...game, turns }), final: game.phase === 'final' ? podium(game) : undefined };
}

function podium(game: Omit<Game, 'deck'>): NonNullable<View['final']> {
  const ids = game.players.map(player => player.id);
  const having = (tally: Tally, score: number) => ids.filter(id => tally[id] === score);
  const most = (tally: Tally) => {
    const best = Math.max(...ids.map(id => tally[id]!));
    return best ? having(tally, best) : [];
  };
  return {
    winners: having(game.total, Math.min(...ids.map(id => game.total[id]!))),
    unlucky: most(game.worst),
    brave: most(game.streak),
  };
}

export const purple: GameRules<Game, Settings> = { deal, advance, viewOf, end };
