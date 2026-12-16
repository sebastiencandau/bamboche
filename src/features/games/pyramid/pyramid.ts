/**
 * Les règles de la Pyramide. Aucune dépendance à Vue ni à Firebase.
 *
 * Le téléphone de l'hôte garde la partie complète (`Game`), reçoit les coups des joueurs et
 * appelle `advance`. Les autres ne reçoivent que `viewOf` : ce qui est visible sur la table.
 */
export type Mode = 'slow' | 'fast';
export type Unit = 'sip' | 'point';
export type Rows = 3 | 5;

export interface Settings {
  mode: Mode;
  unit: Unit;
  rows: Rows;
}

export interface Player {
  id: string;
  name: string;
}

export type Phase =
  | 'memorize' | 'choose' | 'bim' | 'answer' | 'accepted' | 'show' | 'verdict' | 'recap' | 'recite' | 'final';

/** Une carte est un nombre : sa valeur (0 = as, 12 = roi) et sa couleur (0 à 3) s'en déduisent. */
export const valueOf = (card: number) => card % 13;
export const suitOf = (card: number) => Math.floor(card / 13) % 4;

export const HAND = 4;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 30;
const RECITE_COST = 2;
const SECONDS = { memorize: 10, choose: 21, bim: 2, accepted: 2 }; // choose : 1 s pour retourner la carte, 20 pour viser
const GRACE_MS = 600; // laisse arriver les coups partis à la dernière seconde
const ALL_READY_MS = 3000;

type Tally = Record<string, number>;

export interface Hit {
  from: string;
  to: string;
  truth: boolean;
}

export interface Game {
  step: number; // change à chaque écran : un coup ne vaut que pour l'écran où il a été joué
  phase: Phase;
  settings: Settings;
  players: Player[];
  hands: Record<string, number[]>;
  rows: number[][]; // de la base au sommet
  position: number; // carte retournée, en comptant depuis la base
  endsAt?: number;
  done: number; // joueurs ayant répondu à l'écran en cours
  groups: Hit[][]; // une pénalité par groupe en Classique, une cible par groupe en Rapide
  group: number;
  accused: string[];
  proofs: Record<string, number | null>; // carte montrée par chaque accusé, null s'il n'a rien montré
  gain: Tally; // pénalités de la carte en cours
  total: Tally;
  lies: Tally; // mensonges passés inaperçus
  naive: Tally; // mensonges avalés
  errors: Tally;
}

/** Coups reçus pour l'écran en cours, par joueur. */
export type Moves = Record<string, string>;

const zeros = (players: Player[]): Tally => Object.fromEntries(players.map(p => [p.id, 0]));
const plus = (tally: Tally, id: string, amount: number): Tally => ({ ...tally, [id]: (tally[id] ?? 0) + amount });
const go = (game: Game, phase: Phase, patch: Partial<Game> = {}): Game =>
  ({ ...game, done: 0, endsAt: undefined, ...patch, phase, step: game.step + 1 });

const flat = (game: Game) => game.rows.flat();
export const currentCard = (game: Game) => flat(game)[game.position]!;

/** Valeur de la carte en cours : 1 à la base, puis une de plus par étage. */
export function stakes(game: Pick<Game, 'rows' | 'position'>) {
  let seen = 0;
  for (const [floor, row] of game.rows.entries()) {
    seen += row.length;
    if (game.position < seen) return floor + 1;
  }
  return game.rows.length;
}

export function deal(settings: Settings, players: Player[], now: number, step = 1, random = Math.random): Game {
  const pyramid = (settings.rows * (settings.rows + 1)) / 2;
  const packs = Math.ceil((players.length * HAND + pyramid) / 52);
  const deck = Array.from({ length: packs * 52 }, (_, i) => i % 52);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return {
    step, settings, players, phase: 'memorize',
    hands: Object.fromEntries(players.map(p => [p.id, deck.splice(0, HAND)])),
    rows: Array.from({ length: settings.rows }, (_, floor) => deck.splice(0, settings.rows - floor)),
    position: -1,
    endsAt: now + SECONDS.memorize * 1000,
    done: 0, groups: [], group: 0, accused: [], proofs: {},
    gain: zeros(players), total: zeros(players), lies: zeros(players), naive: zeros(players), errors: zeros(players),
  };
}

/**
 * Fait avancer la partie si les coups reçus ou l'heure le permettent, sinon la renvoie telle quelle.
 * `force` : l'hôte n'attend plus.
 */
export function advance(game: Game, moves: Moves, now: number, force = false): Game {
  const expired = force || (game.endsAt !== undefined && now >= game.endsAt + GRACE_MS);
  const played = game.players.filter(p => moves[p.id]).length;
  const everyone = played === game.players.length;
  const target = game.groups[game.group]?.[0]?.to ?? '';

  switch (game.phase) {
    case 'memorize':
      return expired || everyone ? flip(game, now) : game;

    case 'choose':
      if (expired) return reveal(game, moves, now);
      if (everyone && game.endsAt! - now > ALL_READY_MS + 1000) return { ...game, done: played, endsAt: now + ALL_READY_MS };
      return played === game.done ? game : { ...game, done: played };

    case 'bim':
      if (!expired) return game;
      return game.groups.length ? go(game, 'answer', { group: 0 }) : recap(game);

    case 'answer':
      return moves[target] || force ? answer(game, moves[target], now) : game;

    case 'accepted':
      return expired ? nextGroup(game) : game;

    case 'show':
      return show(game, moves, force);

    case 'verdict':
      return moves[target] || force ? nextGroup(game) : game;

    case 'recap':
      if (!force) return game; // l'hôte seul retourne la carte suivante
      return game.position + 1 < flat(game).length ? flip(game, now) : go(game, 'recite');

    case 'recite':
      if (everyone || force) return finish(game, moves);
      return played === game.done ? game : { ...game, done: played };

    case 'final':
      return game;
  }
}

const flip = (game: Game, now: number) =>
  go(game, 'choose', {
    position: game.position + 1,
    endsAt: now + SECONDS.choose * 1000,
    gain: zeros(game.players), groups: [], group: 0, accused: [], proofs: {},
  });

function reveal(game: Game, moves: Moves, now: number): Game {
  const value = valueOf(currentCard(game));
  const ids = new Set(game.players.map(p => p.id));
  const hits = game.players.flatMap<Hit>(({ id: from }) => {
    const to = moves[from];
    return to && to !== from && ids.has(to) ? [{ from, to, truth: game.hands[from]!.some(card => valueOf(card) === value) }] : [];
  });
  const groups = game.settings.mode === 'slow'
    ? hits.map(hit => [hit])
    : game.players.map(p => hits.filter(hit => hit.to === p.id)).filter(group => group.length);
  return go(game, 'bim', { groups, endsAt: now + SECONDS.bim * 1000 });
}

/** La cible envoie "ok", ou les joueurs qu'elle accuse séparés par des virgules. */
function answer(game: Game, move: string | undefined, now: number): Game {
  const group = game.groups[game.group]!;
  const named = new Set(move?.split(','));
  const accused = group.filter(hit => named.has(hit.from)).map(hit => hit.from);
  let { gain, lies, naive } = game;
  for (const hit of group) {
    if (accused.includes(hit.from)) continue;
    gain = plus(gain, hit.to, stakes(game));
    if (!hit.truth) {
      lies = plus(lies, hit.from, 1);
      naive = plus(naive, hit.to, 1);
    }
  }
  const patch = { gain, lies, naive, accused, proofs: {} };
  return accused.length ? go(game, 'show', patch) : go(game, 'accepted', { ...patch, endsAt: now + SECONDS.accepted * 1000 });
}

/** Chaque accusé envoie la place (0 à 3) de la carte qu'il montre. Sa première réponse compte. */
function show(game: Game, moves: Moves, force: boolean): Game {
  const proofs = { ...game.proofs };
  for (const id of game.accused) {
    const place = Number(moves[id] ?? NaN);
    if (!(id in proofs) && Number.isInteger(place) && place >= 0 && place < HAND) proofs[id] = game.hands[id]![place]!;
  }
  const missing = game.accused.filter(id => !(id in proofs));
  if (missing.length && !force) {
    return Object.keys(proofs).length === Object.keys(game.proofs).length ? game : { ...game, proofs };
  }
  for (const id of missing) proofs[id] = null;

  const shown = { ...game, proofs };
  return go(shown, 'verdict', { gain: losers(shown).reduce((gain, id) => plus(gain, id, stakes(game) * 2), game.gain) });
}

const proved = (game: Game, id: string) => {
  const card = game.proofs[id];
  return card !== null && card !== undefined && valueOf(card) === valueOf(currentCard(game));
};

/** Un perdant par accusation : l'accusé qui ne montre pas la bonne carte, sinon la cible. */
const losers = (game: Game) =>
  game.accused.map(id => (proved(game, id) ? game.groups[game.group]![0]!.to : id));

const nextGroup = (game: Game) =>
  game.group + 1 < game.groups.length ? go(game, 'answer', { group: game.group + 1, accused: [], proofs: {} }) : recap(game);

const recap = (game: Game) =>
  go(game, 'recap', { total: Object.fromEntries(game.players.map(({ id }) => [id, game.total[id]! + game.gain[id]!])) });

/** Chacun envoie les 4 valeurs de sa main, dans l'ordre, séparées par des virgules. */
function finish(game: Game, moves: Moves): Game {
  const errors = Object.fromEntries(game.players.map(({ id }) => {
    const guess = (moves[id] ?? '').split(',');
    return [id, game.hands[id]!.filter((card, i) => guess[i] !== String(valueOf(card))).length];
  }));
  const total = Object.fromEntries(game.players.map(({ id }) => [id, game.total[id]! + errors[id]! * RECITE_COST]));
  return go(game, 'final', { errors, total });
}

/** Ce que tout le monde peut voir. Rien de caché ne doit y figurer : ni main, ni carte non retournée, ni mensonge. */
export interface View {
  step: number;
  phase: Phase;
  settings: Settings;
  players: Player[];
  rows: (number | null)[][];
  position: number;
  stakes: number;
  endsAt?: number;
  done: number;
  hits: number;
  group: number;
  groups: number;
  target?: string;
  attackers: string[];
  accused: string[];
  shown: string[];
  proofs: { id: string; card: number | null; outcome: 'true' | 'liar' | 'forgot' }[];
  gain: Tally;
  total: Tally;
  final?: {
    winners: string[];
    liars: string[];
    naive: string[];
    memories: string[];
    errors: Tally;
    hands: Record<string, number[]>;
  };
}

export function viewOf(game: Game): View {
  const group = ['answer', 'accepted', 'show', 'verdict'].includes(game.phase) ? game.groups[game.group] ?? [] : [];
  let seen = 0;
  return {
    step: game.step, phase: game.phase, settings: game.settings, players: game.players,
    rows: game.rows.map(row => row.map(card => (seen++ <= game.position ? card : null))),
    position: game.position,
    stakes: stakes(game),
    endsAt: game.endsAt,
    done: game.done,
    hits: game.phase === 'bim' ? game.groups.flat().length : 0,
    group: game.group,
    groups: game.groups.length,
    target: group[0]?.to,
    attackers: group.map(hit => hit.from),
    accused: game.accused,
    shown: Object.keys(game.proofs),
    proofs: game.phase === 'verdict'
      ? game.accused.map(id => ({
          id,
          card: game.proofs[id] ?? null,
          outcome: proved(game, id) ? 'true' : group.find(hit => hit.from === id)!.truth ? 'forgot' : 'liar',
        }))
      : [],
    gain: game.gain,
    total: game.total,
    final: game.phase === 'final' ? podium(game) : undefined,
  };
}

function podium(game: Game): NonNullable<View['final']> {
  const ids = game.players.map(p => p.id);
  const having = (tally: Tally, score: number) => ids.filter(id => tally[id] === score);
  const most = (tally: Tally) => {
    const best = Math.max(...ids.map(id => tally[id]!));
    return best ? having(tally, best) : [];
  };
  const least = (tally: Tally) => having(tally, Math.min(...ids.map(id => tally[id]!)));
  return {
    winners: least(game.total), liars: most(game.lies), naive: most(game.naive), memories: least(game.errors),
    errors: game.errors, hands: game.hands,
  };
}
