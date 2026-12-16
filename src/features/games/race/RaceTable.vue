<script setup lang="ts">
import { computed } from 'vue';
import GameTable from '../components/GameTable.vue';
import BetPhase from './phases/BetPhase.vue';
import FinalPhase from './phases/FinalPhase.vue';
import GivePhase from './phases/GivePhase.vue';
import RacePhase from './phases/RacePhase.vue';
import TallyPhase from './phases/TallyPhase.vue';
import { race, type View } from './race';

const props = defineProps<{ id: string; view: View; me: string; hosting: boolean; closed: boolean }>();

const SCREENS = { bet: BetPhase, race: RacePhase, give: GivePhase, tally: TallyPhase, final: FinalPhase };

const main = computed(() => {
  if (props.view.phase !== 'tally') return undefined;
  return props.view.round < props.view.settings.races ? 'Course suivante' : 'Voir le résultat';
});
const skip = computed(() => {
  const waiting = props.view.phase === 'give' || (props.view.phase === 'bet' && props.view.done > 0);
  return waiting ? 'Ne plus attendre' : undefined;
});
</script>

<template>
  <GameTable v-bind="props" :rules="race" :screens="SCREENS" lasting="race" :main="main" :skip="skip" :can-end="view.phase === 'bet' && view.round > 1" />
</template>
