import { describe, expect, it } from 'vitest';
import { pairsOf, tally } from './condorcet';

/** Bulletin cohérent avec un ordre de préférence, ex. [2, 0, 1]. */
const ballot = (order: number[]) =>
  pairsOf(order.length).map(([i, j]) => (order.indexOf(i) < order.indexOf(j) ? '1' : '2')).join('');

describe('tally', () => {
  it('élit le choix qui bat tous les autres, même sans majorité de premières places', () => {
    const ballots = [[0, 1, 2], [0, 1, 2], [2, 1, 0], [2, 1, 0], [1, 0, 2]].map(ballot);
    const result = tally(3, ballots);
    expect(result.hasCondorcetWinner).toBe(true);
    expect(result.ranking[0]).toEqual({ choice: 1, duelsWon: 2, rank: 1 });
  });

  it('met ex æquo un cycle parfait', () => {
    const result = tally(3, [[0, 1, 2], [1, 2, 0], [2, 0, 1]].map(ballot));
    expect(result.hasCondorcetWinner).toBe(false);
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
