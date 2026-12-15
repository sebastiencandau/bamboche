import { computed, onScopeDispose, shallowRef, watch } from 'vue';
import { type Poll, type Taken, watchPoll, watchTaken } from './poll.service';

/** Vote en cours et noms restants, en temps réel. `undefined` = pas encore chargé. */
export function usePoll() {
  const poll = shallowRef<Poll | null>();
  const taken = shallowRef<Taken>();

  onScopeDispose(watchPoll(value => (poll.value = value)));

  watch(() => poll.value?.id, (id, _, onCleanup) => {
    taken.value = undefined;
    if (id) onCleanup(watchTaken(id, value => (taken.value = value)));
  }, { immediate: true }); // Firebase peut répondre aussitôt depuis son cache

  const remaining = computed(() =>
    (poll.value?.voters ?? []).map((name, index) => ({ name, index })).filter(v => !taken.value?.[v.index]));

  return { poll, taken, remaining };
}
