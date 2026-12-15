import { get, onValue, push, ref, set, update } from 'firebase/database';
import { fail, uid } from '@/core/session';
import { db } from '@/core/firebase';
import { pairsOf } from './condorcet';

export interface Poll {
  id: string;
  question: string;
  choices: string[];
  voters: string[];
  duels: number; // utilisé par les règles Firebase pour valider la taille d'un bulletin
  open: boolean;
}

/** Votants ayant déjà voté, par index dans `poll.voters`. */
export type Taken = Record<number, true>;

type Unsubscribe = () => void;

const watch = <T>(path: string, read: (value: any) => T, next: (value: T) => void, lost = fail): Unsubscribe =>
  onValue(ref(db, path), snapshot => next(read(snapshot.val())), lost);

export const watchPoll = (next: (poll: Poll | null) => void) =>
  watch('poll', value => (value ? { ...value, voters: value.voters ?? [] } : null), next);

export const watchTaken = (pollId: string, next: (taken: Taken) => void) =>
  watch(`voted/${pollId}`, value => value ?? {}, next);

/** Lisible seulement après avoir voté, ou une fois le vote clos. */
export function watchBallots(pollId: string, next: (ballots: string[]) => void) {
  let received = false;
  return watch<string[]>(
    `votes/${pollId}`,
    value => Object.values(value ?? {}),
    ballots => { received = true; next(ballots); },
    // Lancer un nouveau vote efface celui-ci et coupe la lecture : ce n'est pas une panne.
    error => { if (!received) fail(error); },
  );
}

export const hasVoted = async (pollId: string) =>
  (await get(ref(db, `votes/${pollId}/${uid()}`))).exists();

/**
 * Écriture atomique : le nom est consommé en même temps que le bulletin est déposé.
 * Sans réseau, Firebase ne rejette pas : la promesse attend le retour de la connexion.
 */
export const castBallot = (pollId: string, voter: number, ballot: string) =>
  update(ref(db), {
    [`votes/${pollId}/${uid()}`]: ballot,
    [`claims/${pollId}/${uid()}`]: String(voter),
    [`voted/${pollId}/${voter}`]: true,
  });

/** Lance un vote et efface le précédent. */
export function launchPoll(draft: Pick<Poll, 'question' | 'choices' | 'voters'>, previous: Poll | null) {
  const poll: Poll = {
    ...draft,
    id: push(ref(db, 'poll')).key!,
    duels: pairsOf(draft.choices.length).length,
    open: true,
  };
  const cleanup = previous
    ? { [`votes/${previous.id}`]: null, [`voted/${previous.id}`]: null, [`claims/${previous.id}`]: null }
    : {};
  return update(ref(db), { poll, ...cleanup });
}

export const closePoll = () => set(ref(db, 'poll/open'), false);
