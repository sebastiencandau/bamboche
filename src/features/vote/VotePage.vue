<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { fail } from '@/core/session';
import StateMessage from '@/shared/StateMessage.vue';
import DuelBoard from './components/DuelBoard.vue';
import ResultsBoard from './components/ResultsBoard.vue';
import VoterPicker from './components/VoterPicker.vue';
import { clearDraft, loadDraft } from './draft';
import { castBallot, hasVoted, watchBallots } from './poll.service';
import { usePoll } from './usePoll';

const SLOW_MS = 5000;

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
    if (poll.value?.id !== id) return;
    voted.value = result;
    if (!result) voter.value = loadDraft(id)?.voter;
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

function leave() {
  clearDraft(); // la personne suivante ne doit pas hériter de ces réponses
  pick();
}

async function submit(ballot: string) {
  const { id } = poll.value!;
  sending.value = true;
  notice.value = '';
  const slow = setTimeout(() => {
    notice.value = 'Le réseau ne répond pas. Garde cette page ouverte : ton vote partira dès son retour.';
  }, SLOW_MS);
  try {
    await castBallot(id, voter.value!, ballot);
    clearDraft();
    if (poll.value?.id !== id) return;
    notice.value = '';
    voted.value = true;
  } catch (error) {
    console.error(error);
    await explainRefusal();
  } finally {
    clearTimeout(slow);
    sending.value = false;
  }
}

/** Firebase refuse sans dire pourquoi : on retrouve la raison. */
async function explainRefusal() {
  const { id, voters } = poll.value!;
  const index = voter.value;
  const already = await hasVoted(id).catch(() => false);
  if (poll.value?.id !== id || index === undefined) return;

  if (already) {
    clearDraft();
    voted.value = true;
    notice.value = 'Tu avais déjà voté depuis ce navigateur.';
  } else if (!poll.value.open) {
    notice.value = "Le vote a été clos avant l'arrivée de ton bulletin.";
  } else if (taken.value?.[index]) {
    pick(); // le brouillon reste : pas besoin de refaire les duels sous un autre nom
    notice.value = `Quelqu'un a voté au nom de ${voters[index]}. Tes réponses sont gardées.`;
  } else {
    notice.value = 'Vote refusé. Recharge la page et réessaie.';
  }
}

// Prévient dès que le nom choisi est utilisé ailleurs, sans attendre la fin des duels.
watch([taken, voter], () => {
  if (voter.value !== undefined && taken.value?.[voter.value] && poll.value?.open && !voted.value && !sending.value)
    explainRefusal();
});
</script>

<template>
  <StateMessage v-if="poll === null" title="La piste est vide">
    Aucun vote en cours. Reviens quand l'admin en aura lancé un.
  </StateMessage>

  <template v-else-if="poll">
    <template v-if="resultsOf && ballots">
      <p v-if="notice" class="card" role="alert">{{ notice }}</p>
      <ResultsBoard :poll="poll" :ballots="ballots" />
    </template>
    <template v-else-if="voted === false && taken">
      <DuelBoard
        v-if="voter !== undefined"
        :key="`${poll.id}-${voter}`"
        :poll="poll"
        :voter="voter"
        :sending="sending"
        :error="notice"
        @submit="submit"
        @leave="leave"
      />
      <VoterPicker v-else :poll="poll" :remaining="remaining" :notice="notice" @pick="pick" />
    </template>
  </template>

  <RouterLink to="/vote/admin" class="page-link">Admin</RouterLink>
</template>
