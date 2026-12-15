import { computed, onScopeDispose, shallowRef } from 'vue';
import { type Poll, type Taken, watchPoll, watchTaken } from './poll.service';

/** Un vote et ses noms restants, en temps réel. `undefined` = pas encore chargé, `null` = introuvable. */
export function usePoll(id: string) {
  const poll = shallowRef<Poll | null>();
  const taken = shallowRef<Taken>();

  onScopeDispose(watchPoll(id, value => (poll.value = value)));
  onScopeDispose(watchTaken(id, value => (taken.value = value)));

  const remaining = computed(() =>
    (poll.value?.voters ?? []).map((name, index) => ({ name, index })).filter(v => !taken.value?.[v.index]));

  return { poll, taken, remaining };
}
