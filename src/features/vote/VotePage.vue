<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { fail } from '@/core/session';
import { account } from '@/features/account/account';
import BackLink from '@/shared/BackLink.vue';
import StateMessage from '@/shared/StateMessage.vue';
import DuelBoard from './components/DuelBoard.vue';
import ResultsBoard from './components/ResultsBoard.vue';
import VoterPicker from './components/VoterPicker.vue';
import { clearDraft, loadDraft } from './draft';
import { castBallot, hasVoted, watchBallots } from './poll.service';
import { usePoll } from './usePoll';

const SLOW_MS = 5000;

const props = defineProps<{ id: string }>();

const { poll, taken, remaining } = usePoll(props.id);

const voted = ref<boolean>(); // undefined = pas encore vérifié
const voter = ref<number>();
const ballots = shallowRef<string[]>();
const sending = ref(false);
const notice = ref('');

hasVoted(props.id).then(result => {
  voted.value = result;
  if (!result) voter.value = loadDraft(props.id)?.voter;
}, fail);

const showResults = computed(() => !!poll.value && (!!voted.value || !poll.value.open));

watch(showResults, (show, _, onCleanup) => {
  ballots.value = undefined;
  if (show) onCleanup(watchBallots(props.id, value => (ballots.value = value)));
}, { immediate: true });

function pick(index?: number) {
  voter.value = index;
  notice.value = '';
}

function leave() {
  clearDraft(props.id); // la personne suivante ne doit pas hériter de ces réponses
  pick();
}

async function submit(ballot: string) {
  sending.value = true;
  notice.value = '';
  const slow = setTimeout(() => {
    notice.value = 'Le réseau ne répond pas. Garde cette page ouverte : ton vote partira dès son retour.';
  }, SLOW_MS);
  try {
    await castBallot(props.id, voter.value!, ballot);
    clearDraft(props.id);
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
  const index = voter.value;
  const already = await hasVoted(props.id).catch(() => false);
  if (!poll.value || index === undefined) return; // vote supprimé entre-temps

  if (already) {
    clearDraft(props.id);
    voted.value = true;
    notice.value = 'Tu avais déjà voté depuis ce navigateur.';
  } else if (!poll.value.open) {
    notice.value = "Le vote a été clos avant l'arrivée de ton bulletin.";
  } else if (taken.value?.[index]) {
    pick(); // le brouillon reste : pas besoin de refaire les duels sous un autre nom
    notice.value = `Quelqu'un a voté au nom de ${poll.value.voters[index]}. Tes réponses sont gardées.`;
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
  <BackLink v-if="poll && poll.owner === account?.uid" :to="{ name: 'manage-poll', params: { id }, query: $route.query }">Gérer ce vote</BackLink>

  <StateMessage v-if="poll === null" title="La piste est vide">
    Ce vote n'existe pas ou a été supprimé. Vérifie le lien avec la personne qui te l'a envoyé.
  </StateMessage>

  <template v-else-if="poll">
    <template v-if="showResults && ballots">
      <p v-if="notice" class="card" role="alert">{{ notice }}</p>
      <ResultsBoard :poll="poll" :ballots="ballots" />
    </template>
    <template v-else-if="voted === false && taken">
      <DuelBoard
        v-if="voter !== undefined"
        :key="voter"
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
</template>
