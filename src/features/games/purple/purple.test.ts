import { describe, expect, it } from 'vitest';
import { isRed } from '../cards';
import { advance, candidates, deal, end, type Game, type Guess, guessesFor, isRight, type Settings, viewOf } from './purple';

const people = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, name: `Joueur ${i}` }));
const settings = (over: Partial<Settings> = {}): Settings => ({ mode: 'easy', goal: 3, next: 'order', rounds: 2, cap: 0, unit: 'sip', ...over });
const table = (over: Partial<Game> = {}, options: Partial<Settings> = {}): Game =>
  ({ ...deal(settings(options), people(3), 0), current: 'j0', ...over });

// Pique = 0 à 12 (noir), cœur = 13 à 25 (rouge)
const black = (value: number) => value;
const red = (value: number) => value + 13;
const say = (game: Game, move: string) => advance(game, { [game.current]: move }, 0);

describe('annonces', () => {
  const right = (guess: Guess, drawn: number[], pile: number[] = []) => isRight(guess, drawn, pile);

  it('juge les couleurs', () => {
    expect([right('red', [red(0)]), right('red', [black(0)]), right('black', [black(0)])]).toEqual([true, false, true]);
    expect([right('purple', [red(0), black(1)]), right('purple', [black(0), red(1)]), right('purple', [red(0), red(1)])]).toEqual([true, true, false]);
  });

  it("juge plus et moins sur la dernière carte, l'égalité est perdue", () => {
    const pile = [black(1), black(6)];
    expect([7, 6, 5].map(v => right('plus', [red(v)], pile))).toEqual([true, false, false]);
    expect([7, 6, 5].map(v => right('minus', [red(v)], pile))).toEqual([false, false, true]);
  });

  it('juge inter et exter sur les deux dernières cartes, les bornes sont perdues', () => {
    const pile = [black(0), black(9), black(4)];
    expect([3, 4, 6, 9, 10].map(v => right('inter', [red(v)], pile))).toEqual([false, false, true, false, false]);
    expect([3, 4, 6, 9, 10].map(v => right('exter', [red(v)], pile))).toEqual([true, false, false, false, true]);
  });

  it('propose les annonces du mode et grise les impossibles', () => {
    const open = (mode: Settings['mode'], pile: number[]) => guessesFor(mode, pile).filter(g => g.possible).map(g => g.guess).join(' ');
    expect(guessesFor('hard', []).map(g => g.guess)).toEqual(['red', 'black', 'purple']);
    expect(guessesFor('medium', []).map(g => g.guess)).toEqual(['red', 'black', 'purple', 'inter', 'exter']);
    expect(open('easy', [])).toBe('red black purple');
    expect(open('easy', [5])).toBe('red black purple plus minus');
    expect(open('easy', [12])).toBe('red black purple minus');
    expect(open('easy', [5, 0])).toBe('red black purple plus inter exter');
    expect(open('medium', [4, 5])).toBe('red black purple exter'); // rien entre deux voisines
    expect(open('medium', [0, 12])).toBe('red black purple inter'); // rien hors de as-roi
  });
});

describe('un tour', () => {
  it('empile les bonnes réponses, purple compte pour deux cartes', () => {
    const game = say(table({ deck: [red(0), black(1), red(2)] }), 'purple');
    expect(game).toMatchObject({ phase: 'reveal', won: true, laid: 2, pile: [red(0), black(1)], fine: 0 });
    expect(advance(game, {}, 3000)).toBe(game);
    expect(advance(game, {}, 4000)).toMatchObject({ phase: 'bet', current: 'j0', laid: 2, drawn: [] });
  });

  it("fait payer tout le tas, cartes ratées comprises, puis on recommence à zéro", () => {
    const game = say(table({ deck: [black(0)], pile: [1, 2, 3], laid: 3 }), 'red');
    expect(game).toMatchObject({ won: false, fine: 4, pile: [], basis: [2, 3], laid: 0, total: { j0: 4 }, worst: { j0: 4 } });
    expect(advance(game, {}, 1e9)).toBe(game); // on attend que le joueur ait bu
    expect(say(game, 'go')).toMatchObject({ phase: 'bet', current: 'j0' });
  });

  it('respecte le plafond', () => {
    expect(say(table({ deck: [black(0)], pile: Array(14).fill(1) }, { cap: 10 }), 'red').fine).toBe(10);
  });

  it('ignore les autres joueurs et les annonces interdites', () => {
    const game = table({}, { mode: 'hard' });
    expect(advance(game, { j1: 'red' }, 0)).toBe(game);
    expect(say(game, 'plus')).toBe(game);
    expect(say(table(), 'inter').phase).toBe('bet');
    expect(say(game, 'pass')).toBe(game); // pas encore assez de cartes
  });
});

describe('passer la main', () => {
  const done = (over: Partial<Game> = {}, options: Partial<Settings> = {}) => table({ laid: 3, pile: [1, 2, 3], ...over }, options);

  it("suit l'ordre de la table et lègue le tas", () => {
    expect(say(done(), 'pass')).toMatchObject({ current: 'j1', laid: 0, pile: [1, 2, 3], turns: { j0: 1 } });
    expect(say(done({ current: 'j2' }), 'pass').current).toBe('j0');
  });

  it("donne d'abord la main aux moins servis", () => {
    expect(say(done({ turns: { j0: 0, j1: 1, j2: 0 } }), 'pass').current).toBe('j2');
  });

  it('laisse choisir, seulement parmi ceux à qui il reste des tours', () => {
    expect(say(done({}, { next: 'pick' }), 'pass:j2').current).toBe('j2');
    expect(say(done({ turns: { j0: 0, j1: 0, j2: 2 } }, { next: 'pick' }), 'pass:j2').current).toBe('j1');
    expect(say(done(), 'pass:j2').current).toBe('j1'); // en mode ordre, le choix est ignoré
  });

  it("rejoue s'il ne reste que soi, et finit quand tout le monde a eu ses tours", () => {
    expect(candidates(done({ turns: { j0: 0, j1: 2, j2: 2 } }))).toEqual(['j0']);
    expect(say(done({ turns: { j0: 0, j1: 2, j2: 2 } }), 'pass').current).toBe('j0');
    expect(say(done({ turns: { j0: 1, j1: 2, j2: 2 } }), 'pass').phase).toBe('final');
  });

  it("laisse l'hôte passer un absent", () => {
    expect(advance(table(), {}, 0, true)).toMatchObject({ current: 'j1', turns: { j0: 1 } });
  });
});

it('remélange quand le paquet est épuisé, sans reprendre les cartes du tas', () => {
  const pile = [1, 2, 3, 4, 5];
  const game = say(table({ deck: [6], pile }), 'purple');
  expect(game.drawn).toHaveLength(2);
  expect(game.drawn.some(card => pile.includes(card))).toBe(false);
  expect(new Set([...game.deck, ...game.drawn, ...pile]).size).toBe(52);
});

it('donne bien 51 % de chances à purple avec un paquet neuf', () => {
  let pairs = 0, purple = 0;
  for (let a = 0; a < 52; a++) for (let b = 0; b < 52; b++) if (a !== b) { pairs++; if (isRed(a) !== isRed(b)) purple++; }
  expect(Math.round((purple / pairs) * 100)).toBe(51);
});

it('joue 300 parties au hasard jusqu\'au bout, à égalité de tours, sans montrer la pioche', () => {
  const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
  for (let n = 0; n < 300; n++) {
    const options = settings({ mode: pick(['hard', 'medium', 'easy']), next: pick(['order', 'pick']), goal: 2 + (n % 3), rounds: 1 + (n % 3), cap: pick([0, 10]) });
    let game = deal(options, people(2 + (n % 11)), 0);
    for (let turn = 0; game.phase !== 'final'; turn++) {
      expect(turn).toBeLessThan(50_000);
      const view = viewOf(game);
      expect(view).not.toHaveProperty('deck');
      const open = guessesFor(options.mode, game.pile).filter(g => g.possible).map(g => g.guess);
      game = advance(game, { [game.current]: game.laid >= options.goal ? `pass:${pick(view.next)}` : pick(open) }, turn * 10_000);
    }
    expect(new Set(Object.values(game.turns))).toEqual(new Set([options.rounds]));
    expect(viewOf(game).final!.winners.length).toBeGreaterThan(0);
  }
  expect(end(deal(settings(), people(2), 0)).phase).toBe('final');
});
