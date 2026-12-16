import {
  equalTo, onValue, orderByChild, push, query, ref, remove, serverTimestamp, set, update,
} from 'firebase/database';
import { accountDb, guestDb } from '@/core/firebase';
import { fail, uid } from '@/core/session';
import { type Game, type Moves, type Player, type Settings, type View, viewOf } from './pyramid/pyramid';

/** Une table de jeu, ouverte par un organisateur. */
export interface Table {
  id: string;
  owner: string;
  createdAt: number;
  settings: Settings;
  view?: View; // absent tant que la partie n'a pas commencé
}

/** Forme en base. `state` est du JSON : Firebase effacerait les listes vides et les `null`. */
interface StoredTable extends Settings {
  owner: string;
  createdAt: number;
  step: string;
  state?: string;
}

type Unsubscribe = () => void;

const toTable = (id: string, { owner, createdAt, mode, unit, rows, state }: StoredTable): Table => ({
  id, owner, createdAt, settings: { mode, unit, rows }, view: state ? JSON.parse(state) : undefined,
});

// ── Horloge commune ──────────────────────────────────────────────────────────

let offset = 0;
onValue(ref(guestDb, '.info/serverTimeOffset'), snapshot => (offset = snapshot.val() ?? 0));

/** Heure du serveur : le décompte tombe en même temps sur tous les téléphones. */
export const now = () => Date.now() + offset;

// ── Joueurs : identité anonyme ───────────────────────────────────────────────

const watch = <T>(path: string, read: (value: any) => T, next: (value: T) => void): Unsubscribe =>
  onValue(ref(guestDb, path), snapshot => next(read(snapshot.val())), fail);

export const watchTable = (id: string, next: (table: Table | null) => void) =>
  watch(`games/${id}`, value => value && toTable(id, value), next);

export const watchPlayers = (id: string, next: (players: Player[]) => void) =>
  watch(`gamePlayers/${id}`, value => Object.entries((value ?? {}) as Record<string, string>).map(([id, name]) => ({ id, name })), next);

/** Ma main. N'existe que pendant les quelques secondes où on la mémorise. */
export const watchMyHand = (id: string, next: (hand: number[]) => void) =>
  watch(`gameHands/${id}/${uid()}`, (value?: string) => value?.split(',').map(Number) ?? [], next);

/** Mon coup pour cet écran, retrouvé après un rechargement. */
export const watchMyMove = (id: string, step: number, next: (move: string | undefined) => void) =>
  watch(`gameMoves/${id}/${step}/${uid()}`, value => value ?? undefined, next);

export const joinTable = (id: string, name: string) => set(ref(guestDb, `gamePlayers/${id}/${uid()}`), name);
export const leaveTable = (id: string) => remove(ref(guestDb, `gamePlayers/${id}/${uid()}`));
export const sendMove = (id: string, step: number, move: string) => set(ref(guestDb, `gameMoves/${id}/${step}/${uid()}`), move);

// ── Hôte : compte ────────────────────────────────────────────────────────────

export const watchMyTables = (owner: string, next: (tables: Table[]) => void, lost: (error: Error) => void): Unsubscribe =>
  onValue(
    query(ref(accountDb, 'games'), orderByChild('owner'), equalTo(owner)),
    snapshot => next(Object.entries((snapshot.val() ?? {}) as Record<string, StoredTable>)
      .map(([id, value]) => toTable(id, value))
      .sort((a, b) => b.createdAt - a.createdAt)),
    lost,
  );

export async function createTable(owner: string, settings: Settings) {
  const id = push(ref(accountDb, 'games')).key!;
  await set(ref(accountDb, `games/${id}`), { owner, ...settings, step: '0', createdAt: serverTimestamp() });
  return id;
}

export const updateSettings = (id: string, settings: Partial<Settings>) => update(ref(accountDb, `games/${id}`), settings);
export const removePlayer = (id: string, player: string) => remove(ref(accountDb, `gamePlayers/${id}/${player}`));

/** La partie complète, que seul l'hôte peut lire. Elle survit à un rechargement de son téléphone. */
export const watchGame = (id: string, next: (game: Game | null) => void, lost: (error: Error) => void): Unsubscribe =>
  onValue(ref(accountDb, `gameSecrets/${id}`), snapshot => next(snapshot.exists() ? JSON.parse(snapshot.val()) : null), lost);

export const watchMoves = (id: string, step: number, next: (moves: Moves) => void, lost: (error: Error) => void): Unsubscribe =>
  onValue(ref(accountDb, `gameMoves/${id}/${step}`), snapshot => next(snapshot.val() ?? {}), lost);

/** Écriture atomique : la partie secrète et ce que voit la table avancent ensemble. */
export const publish = (id: string, game: Game) =>
  update(ref(accountDb), {
    [`games/${id}/step`]: String(game.step),
    [`games/${id}/state`]: JSON.stringify(viewOf(game)),
    [`gameSecrets/${id}`]: JSON.stringify(game),
    // Les mains ne sont lisibles que le temps de les retenir.
    [`gameHands/${id}`]: game.phase === 'memorize'
      ? Object.fromEntries(Object.entries(game.hands).map(([player, hand]) => [player, hand.join(',')]))
      : null,
  });

/** Ramène tout le monde à l'accueil de la table, avec les mêmes joueurs. */
export const resetTable = (id: string) =>
  update(ref(accountDb), {
    [`games/${id}/step`]: '0',
    [`games/${id}/state`]: null,
    [`gameSecrets/${id}`]: null,
    [`gameHands/${id}`]: null,
    [`gameMoves/${id}`]: null,
  });

export const deleteTable = (id: string) =>
  update(ref(accountDb), {
    [`games/${id}`]: null,
    [`gamePlayers/${id}`]: null,
    [`gameSecrets/${id}`]: null,
    [`gameHands/${id}`]: null,
    [`gameMoves/${id}`]: null,
  });
