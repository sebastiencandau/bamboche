<script setup lang="ts">
import { type Component, computed, shallowRef, watch } from 'vue';
import { buzz } from '@/shared/buzz';
import { useAction } from '@/shared/useAction';
import { sendMove, watchMyHand, watchMyMove } from '../game.service';
import HostPanel from './HostPanel.vue';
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
import type { Phase, View } from './pyramid';

const props = defineProps<{ id: string; view: View; me: string; hosting: boolean }>();

const SCREENS: Record<Phase, Component> = {
  memorize: MemorizePhase, choose: ChoosePhase, bim: BimPhase, answer: AnswerPhase, accepted: AcceptedPhase,
  show: ShowPhase, verdict: VerdictPhase, recap: RecapPhase, recite: RecitePhase, final: FinalPhase,
};
const TONES: Partial<Record<Phase, string>> = { bim: 'hit', answer: 'hit', accepted: 'hit', show: 'court', verdict: 'court' };

/** Un téléphone qui n'a pas rejoint la table regarde la partie, sur une télé par exemple. */
const playing = computed(() => props.view.players.some(player => player.id === props.me));

const move = shallowRef<string>();
watch(() => props.view.step, (step, _, onCleanup) => {
  move.value = undefined;
  if (playing.value) onCleanup(watchMyMove(props.id, step, value => (move.value = value)));
}, { immediate: true });

const hand = shallowRef<number[]>([]);
watch(() => props.view.phase === 'memorize' && playing.value, (visible, _, onCleanup) => {
  hand.value = [];
  if (visible) onCleanup(watchMyHand(props.id, value => (hand.value = value)));
}, { immediate: true });

const { message, run } = useAction();
async function play(value: string) {
  const { step } = props.view;
  buzz(15);
  const sent = await run(() => sendMove(props.id, step, value), 'Coup non enregistré. Réessaie.');
  if (!sent && props.view.step !== step) message.value = ''; // l'écran a changé entre-temps : trop tard, rien à refaire
}
</script>

<template>
  <div class="table" :class="TONES[view.phase]">
    <div class="backdrop" />
    <component
      :is="SCREENS[view.phase]"
      :key="view.step"
      :view="view"
      :me="playing ? me : undefined"
      :move="move"
      :hand="hand"
      :hosting="hosting"
      @play="play"
    />
    <p v-if="message" class="warning" role="alert">{{ message }}</p>
    <HostPanel v-if="hosting" :id="id" :view="view" :me="me" />
  </div>
</template>

<style scoped lang="scss">
.table {
  --ground: #{$sun};

  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(100%, 560px);
  min-height: calc(100svh - 30px);
  margin: 0 auto;

  &.hit { --ground: #{$tomato}; color: $paper; }
  &.court { --ground: #{$ink}; color: $paper; }
}

.backdrop { position: fixed; inset: 0; z-index: -1; background: var(--ground); transition: background-color 0.25s; }
.warning { margin: 0; font-weight: 700; text-align: center; }

// Les boutons restent lisibles sur le fond sombre des accusations.
.court :deep(.btn:not(.light)) { background: $sun; color: $ink; }
</style>
