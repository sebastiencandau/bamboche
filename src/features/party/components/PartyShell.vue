<script setup lang="ts">
/** Charge la fête et la partage avec ses rubriques. */
import { computed, onScopeDispose, provide, shallowRef } from 'vue';
import StateMessage from '@/shared/StateMessage.vue';
import { useAction } from '@/shared/useAction';
import { computeBudget } from '../budget';
import { PARTY } from '../context';
import type { Party } from '../party';
import { updateParty, watchParty } from '../party.service';
import { usePartyPoll } from '../usePartyPoll';

const props = defineProps<{ id: string }>();

const loaded = shallowRef<Party | null>();
onScopeDispose(watchParty(props.id, value => (loaded.value = value)));

const { message, run } = useAction();
const party = computed(() => loaded.value!); // les rubriques ne s'affichent qu'une fois la fête chargée

provide(PARTY, {
  party,
  budget: computed(() => computeBudget(party.value)),
  polls: {
    place: usePartyPoll(() => loaded.value?.polls?.place),
    food: usePartyPoll(() => loaded.value?.polls?.food),
  },
  save: changes => run(() => updateParty(props.id, changes), 'Modification non enregistrée. Réessaie.'),
});
</script>

<template>
  <template v-if="loaded">
    <RouterLink v-if="$route.name !== 'party'" :to="{ name: 'party', params: { id } }" class="back">
      <span aria-hidden="true">←</span> {{ loaded.name }}
    </RouterLink>
    <RouterView />
    <p v-if="message" class="toast" role="alert">{{ message }}</p>
  </template>
  <StateMessage v-else-if="loaded === null" title="Pas sur la liste">
    Cette fête n'existe pas, ou elle appartient à un autre compte.
  </StateMessage>
</template>

<style scoped lang="scss">
.back {
  display: inline-block;
  margin-bottom: 8px;
  padding: 10px 0;
  font-weight: 600;
  @include long-words;
}

// Visible où qu'on soit dans la page
.toast {
  position: fixed;
  inset: auto $gutter 16px;
  z-index: 1;
  width: fit-content;
  max-width: 560px;
  margin: 0 auto;
  padding: 14px 20px;
  border-radius: 14px;
  background: $tomato-dark;
  color: $paper;
  font-weight: 700;
}
</style>
