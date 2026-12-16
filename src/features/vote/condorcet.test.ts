import { describe, expect, it } from 'vitest';
import { gapsOf, pairsOf, rankFrom, tally } from './condorcet';

/** Bulletin cohérent avec un ordre de préférence, ex. [2, 0, 1]. */
const ballot = (order: number[]) =>
  pairsOf(order.length).map(([i, j]) => (order.indexOf(i) < order.indexOf(j) ? '1' : '2')).join('');

describe('tally', () => {
  it('élit le choix qui bat tous les autres, même sans majorité de premières places', () => {
    const ballots = [[0, 1, 2], [0, 1, 2], [2, 1, 0], [2, 1, 0], [1, 0, 2]].map(ballot);
    const result = tally(3, ballots);
    expect(result.circular).toBe(false);
    expect(result.ranking[0]).toEqual({ choice: 1, rank: 1, won: 2, lost: 0 });
  });

  it('met ex æquo un cycle parfait', () => {
    const result = tally(3, [[0, 1, 2], [1, 2, 0], [2, 0, 1]].map(ballot));
    expect(result.circular).toBe(true);
    expect(result.ranking.map(r => r.rank)).toEqual([1, 1, 1]);
  });

  it('départage un cycle en ignorant sa victoire la plus faible', () => {
    // 0 bat 1 (6-3), 1 bat 2 (7-2), 2 bat 0 (5-4)
    const ballots = [...Array(4).fill([0, 1, 2]), ...Array(3).fill([1, 2, 0]), ...Array(2).fill([2, 0, 1])].map(ballot);
    expect(tally(3, ballots).ranking.map(r => r.choice)).toEqual([0, 1, 2]);
  });

  it('ignore les « sans avis »', () => {
    const result = tally(2, ['0', '0', '2']);
    expect(result.wins).toEqual([[0, 0], [1, 0]]);
    expect(result.ranking[0]!.choice).toBe(1);
  });
});

describe('gapsOf', () => {
  // Vrai vote à 4 votants : B gagne plus de duels (4) que A (3), mais A bat B et ne perd jamais.
  const real = [
    [0, 3, 2, 4, 2, 3],
    [1, 0, 4, 3, 3, 4],
    [2, 0, 0, 3, 3, 2],
    [0, 1, 1, 0, 2, 3],
    [2, 1, 1, 2, 0, 2],
    [1, 0, 2, 0, 2, 0],
  ];

  it("explique l'ordre par le duel avec le suivant", () => {
    const result = rankFrom(real);
    expect(result.ranking.map(r => [r.choice, r.rank, r.won, r.lost])).toEqual([[0, 1, 3, 0], [1, 2, 4, 1], [2, 3, 2, 1], [3, 4, 1, 3], [4, 5, 0, 2], [5, 5, 0, 3]]);
    expect(result.circular).toBe(false);
    expect(gapsOf(result)).toEqual([
      { votes: 3, against: 1, kind: 'won' },
      { votes: 4, against: 0, kind: 'won' },
      { votes: 3, against: 1, kind: 'won' },
      { votes: 2, against: 2, kind: 'draw' },
      { votes: 2, against: 2, kind: 'level' },
    ]);
  });

  it('avoue quand un choix est devant malgré un duel perdu', () => {
    // 0 bat 1 (6-3), 1 bat 2 (7-2), 2 bat 0 (5-4)
    const result = rankFrom([[0, 6, 4], [3, 0, 7], [5, 2, 0]]);
    expect(result.circular).toBe(true);
    expect(result.ranking[0]).toMatchObject({ choice: 0, lost: 1 });
    expect(gapsOf(result).map(gap => gap.kind)).toEqual(['won', 'won']);
  });

  it('signale un choix classé juste devant un autre qui le bat', () => {
    // 1 bat 0 et 2 bat 1 de justesse (2 à 1), mais 0 bat 2 à l'unanimité
    const result = tally(3, ['212', '112', '211']);
    expect(result.ranking.map(r => r.rank)).toEqual([1, 2, 2]);
    expect(gapsOf(result)[0]).toEqual({ votes: 1, against: 2, kind: 'reversed' });
  });
});
