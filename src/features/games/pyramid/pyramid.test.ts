import { describe, expect, it } from 'vitest';
import { valueOf } from '../cards';
import type { Moves } from '../common';
import { advance, currentCard, deal, type Game, type Mode, stakes, viewOf } from './pyramid';

const people = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, name: `Joueur ${i}` }));

/** Table de 4 où j0 et j1 ont un 7, j2 et j3 non. Première carte : un 7. */
function table(mode: Mode = 'slow'): Game {
  const game = deal({ mode, unit: 'sip', rows: 3 }, people(4), 0);
  return {
    ...game,
    hands: { j0: [6, 1, 2, 3], j1: [0, 19, 2, 3], j2: [0, 1, 2, 3], j3: [0, 1, 2, 3] },
    rows: [[32, 8, 9], [10, 11], [12]],
  };
}
const force = (game: Game, moves: Moves = {}) => advance(game, moves, 0, true);
/** Va jusqu'à la réponse de la première cible. */
const aim = (mode: Mode, moves: Moves) => force(force(force(table(mode)), moves));

describe('distribution', () => {
  it('donne 4 cartes à chacun, sans doublon dans un paquet', () => {
    const game = deal({ mode: 'slow', unit: 'sip', rows: 5 }, people(9), 0);
    const cards = [...Object.values(game.hands).flat(), ...game.rows.flat()];
    expect(cards).toHaveLength(51);
    expect(new Set(cards).size).toBe(51);
    expect(game.rows.map(row => row.length)).toEqual([5, 4, 3, 2, 1]);
  });

  it('ajoute un paquet quand un seul ne suffit pas', () => {
    const game = deal({ mode: 'fast', unit: 'sip', rows: 5 }, people(30), 0);
    const cards = [...Object.values(game.hands).flat(), ...game.rows.flat()];
    expect(cards).toHaveLength(135);
    for (const card of new Set(cards)) expect(cards.filter(other => other === card).length).toBeLessThanOrEqual(3);
  });
});

describe('déroulé', () => {
  it('vaut une de plus par étage', () => {
    expect([0, 2, 3, 4, 5].map(position => stakes({ ...table(), position }))).toEqual([1, 1, 2, 2, 3]);
  });

  it("attend la fin du temps, sauf si tout le monde est prêt", () => {
    const ready = { j0: 'ok', j1: 'ok', j2: 'ok' };
    expect(advance(table(), ready, 5000).phase).toBe('memorize');
    expect(advance(table(), { ...ready, j3: 'ok' }, 5000).phase).toBe('choose');
    expect(advance(table(), {}, 10_700).phase).toBe('choose');
  });

  it('raccourcit le décompte quand tous ont choisi, une seule fois', () => {
    const choose = force(table());
    const all = { j0: 'pass', j1: 'pass', j2: 'pass', j3: 'j0' };
    const short = advance(choose, all, 5000);
    expect(short).toMatchObject({ phase: 'choose', step: choose.step, endsAt: 8000, done: 4 });
    expect(advance(short, all, 5100)).toBe(short);
    expect(advance(short, all, 8700).phase).toBe('bim');
  });

  it('ignore ceux qui passent, se visent eux-mêmes ou visent un inconnu', () => {
    expect(force(force(table()), { j0: 'pass', j1: 'j1', j2: 'inconnu' }).groups).toEqual([]);
  });

  it("passe au bilan si personne n'a visé", () => {
    expect(aim('slow', {}).phase).toBe('recap');
  });
});

describe('classique', () => {
  it('traite les pénalités une par une', () => {
    const game = aim('slow', { j0: 'j3', j2: 'j3' });
    expect(game.groups).toHaveLength(2);
    expect(viewOf(game)).toMatchObject({ target: 'j3', attackers: ['j0'] });
  });

  it('fait boire la cible qui accepte, et note le mensonge passé', () => {
    const game = advance(aim('slow', { j2: 'j3' }), { j3: 'ok' }, 0);
    expect(game).toMatchObject({ phase: 'accepted', gain: { j3: 1 }, lies: { j2: 1 }, naive: { j3: 1 } });
  });

  it("n'écoute que la cible", () => {
    const game = aim('slow', { j2: 'j3' });
    expect(advance(game, { j0: 'j2', j1: 'ok' }, 0)).toBe(game);
  });

  const accuse = (from: string, move?: string) => {
    const shown = advance(aim('slow', { [from]: 'j3' }), { j3: from }, 0);
    expect(shown.phase).toBe('show');
    return move === undefined ? force(shown) : advance(shown, { [from]: move }, 0);
  };

  it('double pour la cible qui accuse à tort', () => {
    expect(accuse('j0', '0').gain).toMatchObject({ j0: 0, j3: 2 });
  });
  it('double pour le menteur', () => {
    const game = accuse('j2', '1');
    expect(game.gain).toMatchObject({ j2: 2, j3: 0 });
    expect(viewOf(game).proofs[0]!.outcome).toBe('liar');
  });
  it('double pour celui qui disait vrai mais montre la mauvaise carte', () => {
    const game = accuse('j0', '2');
    expect(game.gain).toMatchObject({ j0: 2, j3: 0 });
    expect(viewOf(game).proofs[0]!.outcome).toBe('forgot');
  });
  it("double pour l'absent que l'hôte passe", () => {
    expect(accuse('j0').gain).toMatchObject({ j0: 2, j3: 0 });
  });
});

describe('rapide', () => {
  it("laisse la cible trier : elle boit pour les uns et accuse les autres", () => {
    const game = aim('fast', { j0: 'j3', j1: 'j3', j2: 'j3' });
    expect(viewOf(game)).toMatchObject({ target: 'j3', attackers: ['j0', 'j1', 'j2'], groups: 1 });

    const show = advance(game, { j3: 'j0,j2' }, 0);
    expect(show).toMatchObject({ phase: 'show', accused: ['j0', 'j2'], gain: { j3: 1 } });

    const half = advance(show, { j0: '0' }, 0);
    expect(half.phase).toBe('show');
    expect(viewOf(half).shown).toEqual(['j0']);

    const verdict = advance(half, { j0: '3', j2: '0' }, 0); // j0 ne peut plus changer de carte
    expect(verdict.gain).toMatchObject({ j0: 0, j2: 2, j3: 3 });
    expect(advance(verdict, { j3: 'go' }, 0)).toMatchObject({ phase: 'recap', total: { j2: 2, j3: 3 } });
  });
});

describe('fin', () => {
  it('compte les erreurs de mémoire, et tout pour celui qui ne répond pas', () => {
    const recite = { ...table(), phase: 'recite' as const };
    const game = advance(recite, { j0: '6,1,2,3', j1: '0,6,2,4', j2: '0,1,2,3' }, 0, true);
    expect(game).toMatchObject({ phase: 'final', errors: { j0: 0, j1: 1, j2: 0, j3: 4 }, total: { j1: 2, j3: 8 } });
    expect(viewOf(game).final).toMatchObject({ winners: ['j0', 'j2'], memories: ['j0', 'j2'], liars: [] });
  });
});

it('joue 300 parties au hasard sans se bloquer ni dévoiler un secret', () => {
  for (let n = 0; n < 300; n++) {
    const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]!;
    const players = people(2 + (n % 20));
    let game = deal({ mode: n % 2 ? 'fast' : 'slow', unit: 'sip', rows: n % 3 ? 3 : 5 }, players, 0);
    let now = 0;
    for (let turn = 0; game.phase !== 'final'; turn++) {
      expect(turn).toBeLessThan(3000);
      const view = viewOf(game);

      // Les cartes cachées, les mains et les mensonges ne sortent jamais du téléphone de l'hôte.
      expect(view.rows.flat().filter(card => card !== null)).toHaveLength(game.position + 1);
      expect(view.final).toBeUndefined();
      expect(JSON.stringify(view)).not.toMatch(/truth|hands|lies|naive/);

      const moves: Moves = {};
      for (const { id } of players) {
        if (Math.random() < 0.1) continue;
        moves[id] = { choose: pick(['pass', pick(players).id]), answer: pick(['ok', view.attackers.join(','), view.attackers[0] ?? '']), show: String(Math.floor(Math.random() * 4)), recite: '0,1,2,3' }[game.phase as string] ?? 'go';
      }
      now += 25_000;
      const before = game;
      game = advance(game, moves, now, Math.random() < 0.3);
      if (before.phase === 'recap') game = game === before ? advance(game, moves, now, true) : game;
      if (game.phase === 'choose' && before.phase !== 'choose') expect(valueOf(currentCard(game))).toBeLessThan(13);
    }
    for (const { id } of players) expect(game.total[id]).toBeGreaterThanOrEqual(0);
  }
});
