<script setup lang="ts">
import { computed } from 'vue';
import GameTable, { type Tone } from '../components/GameTable.vue';
import { nameIn } from '../wording';
import BetPhase from './phases/BetPhase.vue';
import FinalPhase from './phases/FinalPhase.vue';
import RevealPhase from './phases/RevealPhase.vue';
import { purple, type View } from './purple';

const props = defineProps<{ id: string; view: View; me: string; hosting: boolean; closed: boolean }>();

const SCREENS = { bet: BetPhase, reveal: RevealPhase, final: FinalPhase };
const TONES: Record<string, Tone> = { reveal: 'purple' };

const skip = computed(() => {
  const { phase, current, won } = props.view;
  if (current === props.me) return undefined;
  if (phase === 'bet') return `Passer ${nameIn(props.view)(current)}`;
  return phase === 'reveal' && !won ? 'Continuer à sa place' : undefined;
});
</script>

<template>
  <GameTable v-bind="props" :rules="purple" :screens="SCREENS" :tones="TONES" :skip="skip" :can-end="view.phase === 'bet'" />
</template>
