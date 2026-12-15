/**
 * Dépouillement Condorcet. Aucune dépendance à Vue ni à Firebase.
 *
 * Un bulletin est une chaîne d'un caractère par duel, dans l'ordre de `pairsOf` :
 * "1" = premier choix préféré, "2" = second, "0" = sans avis.
 */
export type Answer = '0' | '1' | '2';

export interface Ranked {
  choice: number; // index du choix
  duelsWon: number;
  rank: number; // les ex æquo partagent le même rang
}

export interface Tally {
  wins: number[][]; // wins[i][j] = voix préférant i à j
  ranking: Ranked[];
  hasCondorcetWinner: boolean;
}

export function pairsOf(n: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
  return pairs;
}

export function tally(n: number, ballots: string[]): Tally {
  const wins = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const pairs = pairsOf(n);
  for (const ballot of ballots) {
    pairs.forEach(([i, j], k) => {
      if (ballot[k] === '1') wins[i]![j]!++;
      if (ballot[k] === '2') wins[j]![i]!++;
    });
  }

  const paths = schulzePaths(wins);
  const scores = paths.map((_, i) => victories(paths, i));
  const ranking = wins
    .map((_, choice) => ({
      choice,
      duelsWon: victories(wins, choice),
      rank: 1 + scores.filter(score => score > scores[choice]!).length,
    }))
    .sort((a, b) => a.rank - b.rank || a.choice - b.choice);

  return { wins, ranking, hasCondorcetWinner: ranking.some(r => r.duelsWon === n - 1) };
}

/** Schulze : garde le vainqueur de Condorcet en tête et départage les cycles (A > B > C > A). */
function schulzePaths(wins: number[][]): number[][] {
  const n = wins.length;
  const p = wins.map((row, i) => row.map((votes, j) => (votes > wins[j]![i]! ? votes : 0)));
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (i !== j && i !== k && j !== k)
          p[i]![j] = Math.max(p[i]![j]!, Math.min(p[i]![k]!, p[k]![j]!));
  return p;
}

const victories = (m: number[][], i: number) => m[i]!.filter((v, j) => v > m[j]![i]!).length;
