import { computed, shallowRef, watch } from 'vue';
import { tally } from '@/features/vote/condorcet';
import { type Poll, type Taken, watchBallots, watchPoll, watchTaken } from '@/features/vote/poll.service';

export interface PartyPoll {
  id: string;
  open: boolean;
  votes: number;
  voters: number;
  winners: string[]; // vide tant que le vote est ouvert, ou si personne n'a voté
}

/** Suit un vote rattaché à la fête. `undefined` s'il n'y en a pas, ou s'il a été supprimé. */
export function usePartyPoll(pollId: () => string | undefined) {
  const poll = shallowRef<Poll | null>();
  const taken = shallowRef<Taken>({});
  const ballots = shallowRef<string[]>([]);

  watch(pollId, (id, _, onCleanup) => {
    poll.value = undefined;
    taken.value = {};
    if (!id) return;
    onCleanup(watchPoll(id, value => (poll.value = value)));
    onCleanup(watchTaken(id, value => (taken.value = value)));
  }, { immediate: true });

  // Les bulletins ne sont lisibles qu'à la clôture.
  watch(() => (poll.value && !poll.value.open ? poll.value.id : undefined), (id, _, onCleanup) => {
    ballots.value = [];
    if (id) onCleanup(watchBallots(id, value => (ballots.value = value)));
  }, { immediate: true });

  return computed<PartyPoll | undefined>(() => {
    if (!poll.value) return undefined;
    const { id, open, choices, voters } = poll.value;
    return {
      id, open,
      voters: voters.length,
      votes: voters.filter((_, index) => taken.value[index]).length,
      winners: ballots.value.length
        ? tally(choices.length, ballots.value).ranking.filter(r => r.rank === 1).map(r => choices[r.choice]!)
        : [],
    };
  });
}
