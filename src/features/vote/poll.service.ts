import {
  equalTo, get, onValue, orderByChild, query, ref, serverTimestamp, set, update,
} from 'firebase/database';
import { accountDb, guestDb } from '@/core/firebase';
import { fail, uid } from '@/core/session';
import { pairsOf } from './condorcet';

export interface PollDraft {
  question: string;
  choices: string[];
  voters: string[];
}

export interface Poll extends PollDraft {
  id: string;
  owner: string; // uid du compte organisateur
  duels: number; // utilisé par les règles Firebase pour valider la taille d'un bulletin
  open: boolean;
  createdAt: number;
}

/** Votants ayant déjà voté, par index dans `poll.voters`. */
export type Taken = Record<number, true>;

type Unsubscribe = () => void;

// ── Participants : identité anonyme ──────────────────────────────────────────

const watch = <T>(path: string, read: (value: any) => T, next: (value: T) => void, lost = fail): Unsubscribe =>
  onValue(ref(guestDb, path), snapshot => next(read(snapshot.val())), lost);

export const watchPoll = (id: string, next: (poll: Poll | null) => void) =>
  watch(`polls/${id}`, value => value && { ...value, id }, next);

export const watchTaken = (pollId: string, next: (taken: Taken) => void) =>
  watch(`voted/${pollId}`, value => value ?? {}, next);

/** Lisible seulement après avoir voté, ou une fois le vote clos. */
export function watchBallots(pollId: string, next: (ballots: string[]) => void) {
  let received = false;
  return watch<string[]>(
    `votes/${pollId}`,
    value => Object.values(value ?? {}),
    ballots => { received = true; next(ballots); },
    // Supprimer un vote coupe la lecture de ses bulletins : ce n'est pas une panne.
    error => { if (!received) fail(error); },
  );
}

export const hasVoted = async (pollId: string) =>
  (await get(ref(guestDb, `votes/${pollId}/${uid()}`))).exists();

/**
 * Écriture atomique : le nom est consommé en même temps que le bulletin est déposé.
 * Sans réseau, Firebase ne rejette pas : la promesse attend le retour de la connexion.
 */
export const castBallot = (pollId: string, voter: number, ballot: string) =>
  update(ref(guestDb), {
    [`votes/${pollId}/${uid()}`]: ballot,
    [`claims/${pollId}/${uid()}`]: String(voter),
    [`voted/${pollId}/${voter}`]: true,
  });

// ── Organisateur : compte ────────────────────────────────────────────────────

/** Votes de l'organisateur, du plus récent au plus ancien. */
export const watchMyPolls = (owner: string, next: (polls: Poll[]) => void, lost: (error: Error) => void): Unsubscribe =>
  onValue(
    query(ref(accountDb, 'polls'), orderByChild('owner'), equalTo(owner)),
    snapshot => {
      const polls: Record<string, Omit<Poll, 'id'>> = snapshot.val() ?? {};
      next(Object.entries(polls)
        .map(([id, poll]) => ({ ...poll, id }))
        .sort((a, b) => b.createdAt - a.createdAt));
    },
    lost,
  );

/** Identifiant du lien : court, sans caractères ambigus, et impossible à deviner (60 bits). */
function createId() {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => alphabet[byte % 32]).join('');
}

/** `attachTo` : chemin où noter l'identifiant du vote, pour le rattacher à une fête. */
export async function createPoll(owner: string, draft: PollDraft, attachTo?: string) {
  const id = createId();
  const poll = {
    ...draft,
    owner,
    duels: pairsOf(draft.choices.length).length,
    open: true,
    createdAt: serverTimestamp(),
  };
  await update(ref(accountDb), { [`polls/${id}`]: poll, ...(attachTo && { [attachTo]: id }) });
  return id;
}

export const closePoll = (id: string) => set(ref(accountDb, `polls/${id}/open`), false);

/** Efface le vote et tous ses bulletins. */
export const deletePoll = (id: string) =>
  update(ref(accountDb), {
    [`polls/${id}`]: null,
    [`votes/${id}`]: null,
    [`voted/${id}`]: null,
    [`claims/${id}`]: null,
  });
