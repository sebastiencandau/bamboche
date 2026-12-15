<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { fail } from '@/core/session';
import StateMessage from '@/shared/StateMessage.vue';
import DuelBoard from './components/DuelBoard.vue';
import ResultsBoard from './components/ResultsBoard.vue';
import VoterPicker from './components/VoterPicker.vue';
import { castBallot, hasVoted, watchBallots } from './poll.service';
import { usePoll } from './usePoll';

const { poll, taken, remaining } = usePoll();

const voted = ref<boolean>(); // undefined = pas encore vérifié
const voter = ref<number>();
const ballots = shallowRef<string[]>();
const sending = ref(false);
const notice = ref('');

watch(() => poll.value?.id, async id => {
  voted.value = voter.value = undefined;
  notice.value = '';
  if (!id) return;
  try {
    const result = await hasVoted(id);
    if (poll.value?.id === id) voted.value = result;
  } catch (error) {
    fail(error);
  }
}, { immediate: true });

const resultsOf = computed(() => (poll.value && (voted.value || !poll.value.open) ? poll.value.id : undefined));

watch(resultsOf, (id, _, onCleanup) => {
  ballots.value = undefined;
  if (id) onCleanup(watchBallots(id, value => (ballots.value = value)));
}, { immediate: true });

function pick(index?: number) {
  voter.value = index;
  notice.value = '';
}

async function submit(ballot: string) {
  const { id, voters } = poll.value!;
  const index = voter.value!;
  sending.value = true;
  notice.value = '';
  try {
    await castBallot(id, index, ballot);
    if (poll.value?.id === id) voted.value = true;
  } catch (error) {
    console.error(error);
    if (poll.value?.id !== id) return;
    if (taken.value?.[index]) {
      pick();
      notice.value = `Quelqu'un vient de voter au nom de ${voters[index]}.`;
    } else {
      notice.value = 'Vote non enregistré. Vérifie ta connexion et réessaie.';
    }
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <StateMessage v-if="poll === null" title="La piste est vide">
    Aucun vote en cours. Reviens quand l'admin en aura lancé un.
  </StateMessage>

  <template v-else-if="poll">
    <ResultsBoard v-if="resultsOf && ballots" :poll="poll" :ballots="ballots" />
    <template v-else-if="voted === false && taken">
      <DuelBoard
        v-if="voter !== undefined"
        :key="`${poll.id}-${voter}`"
        :poll="poll"
        :voter="poll.voters[voter]!"
        :sending="sending"
        :error="notice"
        @submit="submit"
        @leave="pick()"
      />
      <VoterPicker v-else :poll="poll" :remaining="remaining" :notice="notice" @pick="pick" />
    </template>
  </template>

  <p class="admin-link"><RouterLink to="/vote/admin">Admin</RouterLink></p>
</template>

<style scoped lang="scss">
.admin-link { margin: 64px 0 0; font-size: 15px; }
</style>
