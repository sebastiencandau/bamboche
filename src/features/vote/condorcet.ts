/**
 * Dépouillement Condorcet. Aucune dépendance à Vue ni à Firebase.
 *
 * Un bulletin est une chaîne d'un caractère par duel, dans l'ordre de `pairsOf` :
 * "1" = premier choix préféré, "2" = second, "0" = sans avis.
 */
export type Answer = '0' | '1' | '2';

export interface Ranked {
  choice: number; // index du choix
  rank: number; // les ex æquo partagent le même rang
  won: number; // duels gagnés
  lost: number; // duels perdus
}

export interface Tally {
  wins: number[][]; // wins[i][j] = voix préférant i à j
  ranking: Ranked[];
  /** Des choix se battent en rond : quelqu'un est classé devant un choix qui le bat. */
  circular: boolean;
}

/** Ce qui sépare un choix du suivant au classement, vu depuis celui du dessus. */
export interface Gap {
  votes: number;
  against: number;
  kind: 'won' | 'draw' | 'level' | 'reversed'; // gagné, égalité départagée, même rang, perdu mais devant quand même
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

  return rankFrom(wins);
}

/** Classe les choix à partir des duels seuls. */
export function rankFrom(wins: number[][]): Tally {
  const paths = schulzePaths(wins);
  const scores = paths.map((_, i) => victories(paths, i));
  const ranking = wins
    .map((_, choice) => ({
      choice,
      rank: 1 + scores.filter(score => score > scores[choice]!).length,
      won: victories(wins, choice),
      lost: wins.filter((row, j) => row[choice]! > wins[choice]![j]!).length,
    }))
    .sort((a, b) => a.rank - b.rank || a.choice - b.choice);

  const circular = ranking.some((high, i) => ranking.slice(i + 1).some(low => wins[low.choice]![high.choice]! > wins[high.choice]![low.choice]!));
  return { wins, ranking, circular };
}

/** Un écart entre chaque choix et le suivant : c'est ce qui explique l'ordre, pas le nombre de duels gagnés. */
export function gapsOf({ wins, ranking }: Tally): Gap[] {
  return ranking.slice(1).map((low, i) => {
    const high = ranking[i]!;
    const votes = wins[high.choice]![low.choice]!;
    const against = wins[low.choice]![high.choice]!;
    const kind = high.rank === low.rank ? 'level' : votes > against ? 'won' : votes === against ? 'draw' : 'reversed';
    return { votes, against, kind };
  });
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
