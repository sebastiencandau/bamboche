import { describe, expect, it } from 'vitest';
import { advance, budgets, capOf, deal, type Game, owed, parseBet, PAYOUT, type Settings, targetsOf, viewOf } from './race';
import { finishLine, gapAt, homeMs, MAX_GAP, positionOf, READY_MS, SETTLE_MS, sprintScore } from './track';

const people = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, name: `Joueur ${i}` }));
const settings = (over: Partial<Settings> = {}): Settings => ({ races: 3, max: 5, unit: 'sip', ...over });
const bets = (...list: string[]) => Object.fromEntries(list.map((bet, i) => [`j${i}`, bet]));

/** Déroule la course : `play` donne le score de chaque joueur à chaque épreuve, `undefined` s'il ne touche à rien. */
function run(game: Game, play: (id: string) => number | undefined) {
  const legs = [game];
  while (game.phase === 'race') {
    const open = game.course.finishAt === undefined;
    const moves = Object.fromEntries(Object.keys(game.bets).flatMap(id => {
      const score = open ? play(id) : undefined;
      return score === undefined ? [] : [[id, String(score)]];
    }));
    game = advance(game, moves, game.endsAt! + 650);
    legs.push(game);
  }
  return { game, legs };
}
const off = (players: number, list: string[], over?: Partial<Settings>) => advance(deal(settings(over), people(players)), bets(...list), 0, true);

/** Partie arrêtée à l'arrivée, avec un ordre choisi. */
const finished = (players: number, list: string[], order = [0, 1, 2, 3, 4], over?: Partial<Settings>): Game =>
  ({ ...off(players, list, over), phase: 'give', order });

describe('paris', () => {
  it('refuse un cheval ou une mise qui n\'existe pas', () => {
    expect(parseBet('4:5', settings())).toEqual({ horse: 4, stake: 5 });
    expect(['5:1', '-1:1', '0:0', '0:6', '0:1.5', '0', '', undefined].map(move => parseBet(move, settings()))).toEqual(Array(8).fill(undefined));
  });

  it('attend tout le monde, sauf si l\'hôte force', () => {
    const game = deal(settings(), people(3));
    const waiting = advance(game, bets('0:1', '1:2'), 0);
    expect([waiting.phase, waiting.done, waiting.step]).toEqual(['bet', 2, 1]);
    expect(advance(waiting, bets('0:1', '1:2'), 0)).toBe(waiting);
    expect(advance(waiting, bets('0:1', '1:2'), 0, true)).toMatchObject({ phase: 'race', bets: { j0: { horse: 0, stake: 1 } } });
    expect(advance(waiting, {}, 0, true).phase).toBe('bet'); // personne n'a misé : pas de course
  });
});

describe('course', () => {
  it('passe par trois sprints puis l\'arrivée, sans à-coup d\'un tronçon à l\'autre', () => {
    const { game, legs } = run(off(3, ['0:1', '1:2', '1:3']), () => 60);
    const races = legs.filter(leg => leg.phase === 'race');
    expect(races.map(leg => leg.course.sprints.length)).toEqual([1, 2, 3, 3]);
    expect([...game.order].sort()).toEqual([0, 1, 2, 3, 4]);
    races.slice(1).forEach((leg, i) => {
      const at = leg.course.sprints[i]!.appliedAt!;
      for (let horse = 0; horse < 5; horse++) {
        for (const time of [at - 3000, at]) expect(gapAt(leg.course.gaps[horse]!, time)).toBeCloseTo(gapAt(races[i]!.course.gaps[horse]!, time), 5);
      }
    });
  });

  it('montre à l\'écran l\'ordre d\'arrivée annoncé', () => {
    for (let n = 0; n < 200; n++) {
      const { game, legs } = run(off(1, ['0:1']), () => 50);
      const { course } = legs.filter(leg => leg.phase === 'race').at(-1)!;
      const line = finishLine(course)!;
      const crossing = [0, 1, 2, 3, 4].map(horse => {
        expect(positionOf(course, horse, course.finishAt!)).toBeLessThan(line);
        let time = course.finishAt!;
        while (positionOf(course, horse, time) < line) time += 2;
        expect(time).toBeLessThanOrEqual(course.finishAt! + homeMs(course) + 2);
        expect(Math.abs(course.gaps[horse]!.at(-1)![1])).toBeLessThanOrEqual(MAX_GAP + 24);
        return time;
      });
      expect(game.order.map(horse => crossing[horse]!)).toEqual([...crossing].sort((a, b) => a - b));
    }
  });

  it('fait la moyenne de l\'écurie sans compter les absents', () => {
    const start = off(4, ['0:1', '0:1', '0:1', '1:1']);
    const judged = advance(start, { j0: '100', j1: '50' }, start.endsAt!);
    expect(judged.course.sprints[0]).toMatchObject({ scores: { j0: 100, j1: 50 } });
    expect(judged.course.sprints[0]!.horses!.slice(0, 2)).toEqual([75, 0]); // l'écurie 1 n'a personne : zéro
  });

  it('ignore un score impossible', () => {
    const start = off(2, ['0:1', '1:1']);
    expect(advance(start, { j0: '900', j1: 'abc' }, start.endsAt!).course.sprints[0]!.scores).toEqual({});
  });

  it('laisse faire le sort si personne n\'a pu jouer', () => {
    const start = off(2, ['0:1', '1:1']);
    expect(advance(start, {}, start.endsAt!).course.sprints[0]!.horses!.every(score => score >= 40)).toBe(true);
  });

  it('reprend après une absence de l\'hôte', () => {
    const start = off(2, ['0:1', '1:1']);
    const back = start.endsAt! + 20_000;
    const { course, startsAt } = advance(start, {}, back);
    expect(startsAt + course.sprints[0]!.appliedAt!).toBeGreaterThan(back);
    expect(startsAt + course.sprints[1]!.at).toBeGreaterThan(back + 5000);
  });

  it('récompense l\'adresse sans garantir la victoire', () => {
    const rate = (score: number | undefined) => {
      let wins = 0;
      for (let n = 0; n < 1500; n++) if (run(off(2, ['0:1', '1:1']), id => (id === 'j0' ? score : 60)).game.order[0] === 0) wins++;
      return wins / 1500;
    };
    expect(rate(undefined)).toBeLessThan(0.05);
    const best = rate(100);
    expect(best).toBeGreaterThan(0.4);
    expect(best).toBeLessThan(0.8);
  });

  it('fait avancer les meilleurs sprinteurs et reculer les autres, sans que rien ne bouge avant', () => {
    for (let n = 0; n < 300; n++) {
      const { legs } = run(off(2, ['0:1', '1:1']), () => Math.round(Math.random() * 100));
      for (const { course } of legs.filter(leg => leg.phase === 'race').slice(1)) {
        const { at, horses, appliedAt } = course.sprints.filter(sprint => sprint.appliedAt).at(-1)!;
        const usual = horses!.reduce((a, b) => a + b) / 5;
        horses!.forEach((score, horse) => {
          const [hidden, back, after] = [at - READY_MS, appliedAt!, appliedAt! + SETTLE_MS].map(time => gapAt(course.gaps[horse]!, time)) as [number, number, number];
          expect(back).toBeCloseTo(hidden);
          if (score > usual) expect(after).toBeGreaterThanOrEqual(back);
          if (score < usual) expect(after).toBeLessThanOrEqual(back);
        });
      }
    }
  });

  it('note les appuis', () => {
    expect([0, 30, 60, 75, 90].map(sprintScore)).toEqual([0, 40, 80, 100, 100]);
  });
});

describe('pénalités', () => {
  it('paie selon la place, avec un barème équilibré', () => {
    const game = finished(5, ['0:3', '1:3', '2:3', '3:3', '4:3']);
    expect(PAYOUT.reduce((a, b) => a + b)).toBe(0);
    expect(budgets(game)).toEqual({ j0: 6, j1: 3 });
    expect(owed(game)).toEqual({ j0: 0, j1: 0, j2: 0, j3: 3, j4: 6 });
  });

  it('ne donne rien à sa propre écurie, ni plus que son budget', () => {
    const game = finished(3, ['0:2', '0:1', '4:1']);
    expect(targetsOf(game, 'j0').map(player => player.id)).toEqual(['j2']);
    const after = advance(game, { j0: 'j1:2,j2:9,inconnu:1', j1: 'j2:-4' }, 0);
    expect(after.gifts).toEqual([{ from: 'j0', to: 'j2', count: 4 }]);
    expect(after.drinks).toEqual({ j0: 0, j1: 0, j2: 6 });
  });

  it('plafonne la note, cadeaux compris', () => {
    const game = finished(4, ['0:5', '0:5', '0:5', '4:5']);
    const after = advance(game, { j0: 'j3:10', j1: 'j3:10', j2: 'j3:10' }, 0);
    expect(after.drinks.j3).toBe(capOf(game.settings));
    expect(after.total.j3).toBe(15);
  });

  it('offre une tournée si personne n\'avait misé sur le gagnant', () => {
    expect(owed(finished(2, ['2:3', '4:1']))).toEqual({ j0: 1, j1: 3 });
  });

  it('passe directement au bilan s\'il n\'y a rien à donner', () => {
    const all = run(off(2, ['0:1', '0:1']), () => undefined).game; // même écurie : personne à viser
    expect(all.phase).toBe('tally');
  });

  it('enchaîne les courses puis désigne les moins servis', () => {
    let game = advance(finished(2, ['0:1', '4:2'], undefined, { races: 2 }), { j0: 'j1:2' }, 0);
    expect(game.phase).toBe('tally');
    game = advance(game, {}, 0, true);
    expect(game).toMatchObject({ phase: 'bet', round: 2, bets: {}, total: { j0: 0, j1: 6 } });
    game = advance({ ...finished(2, ['0:1', '4:2'], undefined, { races: 2 }), round: 2 }, {}, 0, true);
    expect(viewOf(advance(game, {}, 0, true)).final).toMatchObject({ winners: ['j0'], unlucky: ['j1'], generous: [] });
  });
});
