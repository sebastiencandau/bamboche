<script setup lang="ts">
import { computed } from 'vue';
import GameTable, { type Tone } from '../components/GameTable.vue';
import { listOf, nameIn } from '../wording';
import AcceptedPhase from './phases/AcceptedPhase.vue';
import AnswerPhase from './phases/AnswerPhase.vue';
import BimPhase from './phases/BimPhase.vue';
import ChoosePhase from './phases/ChoosePhase.vue';
import FinalPhase from './phases/FinalPhase.vue';
import MemorizePhase from './phases/MemorizePhase.vue';
import RecapPhase from './phases/RecapPhase.vue';
import RecitePhase from './phases/RecitePhase.vue';
import ShowPhase from './phases/ShowPhase.vue';
import VerdictPhase from './phases/VerdictPhase.vue';
import { pyramid, type View } from './pyramid';

const props = defineProps<{ id: string; view: View; me: string; hosting: boolean; closed: boolean }>();

const SCREENS = {
  memorize: MemorizePhase, choose: ChoosePhase, bim: BimPhase, answer: AnswerPhase, accepted: AcceptedPhase,
  show: ShowPhase, verdict: VerdictPhase, recap: RecapPhase, recite: RecitePhase, final: FinalPhase,
};
const TONES: Record<string, Tone> = { bim: 'hit', answer: 'hit', accepted: 'hit', show: 'court', verdict: 'court' };

const main = computed(() => {
  if (props.view.phase !== 'recap') return undefined;
  return props.view.position + 1 < props.view.rows.flat().length ? 'Carte suivante' : 'Dernière épreuve';
});

const skip = computed(() => {
  const { phase, target, accused, shown } = props.view;
  const name = nameIn(props.view);
  if (phase === 'memorize' || phase === 'choose' || phase === 'recite') return 'Ne plus attendre';
  if (phase === 'answer' && target !== props.me) return `Passer : ${name(target)} accepte`;
  if (phase === 'show') return `Passer : ${listOf(accused.filter(id => !shown.includes(id)).map(name))} ne montre rien`;
  if (phase === 'verdict' && target !== props.me) return 'Continuer à sa place';
  return undefined;
});
</script>

<template>
  <GameTable v-bind="props" :rules="pyramid" :screens="SCREENS" :tones="TONES" :with-hand="view.phase === 'memorize'" :main="main" :skip="skip" />
</template>
