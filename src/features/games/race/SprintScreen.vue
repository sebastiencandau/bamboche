<script setup lang="ts">
/** Le sprint, en plein écran : on tape, on lit la moyenne de l'écurie, et la piste revient pour montrer le résultat. */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { buzz } from '@/shared/buzz';
import { listOf, nameIn } from '../wording';
import { STABLE } from './horses';
import { ridersOf, type View } from './race';
import { drawPortrait } from './scene';
import { type Sprint, SPRINT_MS, sprintScore } from './track';

const props = defineProps<{
  view: View;
  me: string;
  move?: string;
  sprint: Sprint;
  time: number;
  lost: boolean; // l'hôte ne répond plus
  hosting: boolean;
}>();
const emit = defineEmits<{ score: [score: number] }>();

const horse = computed(() => props.view.bets[props.me]!.horse);
const left = computed(() => props.sprint.at + SPRINT_MS - props.time);
const stage = computed(() => {
  if (props.sprint.horses) return 'result';
  if (props.time < props.sprint.at) return 'ready';
  return left.value > 0 ? 'tap' : 'wait';
});

const taps = ref(0);
const score = computed(() => (props.move === undefined ? sprintScore(taps.value) : Number(props.move)));
let pace = 0; // rythme des derniers appuis, de 0 à 1 : mon cheval galope à cette allure

function press() {
  if (stage.value !== 'tap') return;
  taps.value++;
  pace = Math.min(1, pace + 0.16);
  buzz(8);
}
function key(event: KeyboardEvent) {
  if (event.code !== 'Space' && event.code !== 'Enter') return;
  event.preventDefault();
  if (!event.repeat) press();
}

watch(stage, now => {
  if (now === 'tap') buzz([60, 40, 60]);
  if (now === 'wait' && taps.value && props.move === undefined) emit('score', sprintScore(taps.value));
  if (now === 'result') buzz(40);
});

const riders = computed(() => ridersOf(props.view.bets, horse.value).map(id => ({
  id,
  name: id === props.me ? 'Toi' : nameIn(props.view)(id),
  score: props.sprint.scores?.[id],
})));
const mates = computed(() => listOf(riders.value.filter(rider => rider.id !== props.me).map(rider => rider.name)));
const best = computed(() => {
  const { horses } = props.sprint;
  if (!horses) return '';
  const top = Math.max(...horses);
  return horses[horse.value] === top ? 'Meilleur sprint de la course !' : `Le meilleur : ${STABLE[horses.indexOf(top)]!.name}, ${top} %`;
});

const root = ref<HTMLButtonElement>();
const canvas = ref<HTMLCanvasElement>();
let frame = 0;
onMounted(() => {
  root.value!.focus({ preventScroll: true });
  const ctx = canvas.value!.getContext('2d')!;
  let last = performance.now();
  let x = 0;
  const draw = (clock: number) => {
    const ms = Math.min(50, clock - last);
    last = clock;
    pace *= Math.exp(-ms * 0.0016);
    x += ms * (0.12 + pace * 0.6);
    drawPortrait(ctx, horse.value, x);
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
});
onUnmounted(() => cancelAnimationFrame(frame));
</script>

<template>
  <button ref="root" class="sprint" :class="stage" @pointerdown.prevent="press" @keydown="key" @contextmenu.prevent>
    <span v-if="stage === 'tap'" class="fill" :style="{ transform: `scaleY(${score / 100})` }" />
    <canvas ref="canvas" aria-hidden="true" />
    <span class="clock"><i v-if="stage === 'tap'" :style="{ transform: `scaleX(${left / SPRINT_MS})` }" /></span>

    <span class="text">
      <template v-if="stage === 'ready'">
        <b>Sprint dans {{ Math.max(1, Math.ceil((sprint.at - time) / 1000)) }}</b>
        <span>Tape l'écran le plus vite possible{{ mates && `. Tu cours avec ${mates}` }}.</span>
      </template>
      <template v-else-if="stage === 'tap'">
        <b class="huge">TAPE !</b>
        <b>{{ score }} %</b>
      </template>
      <template v-else-if="stage === 'wait'">
        <b class="huge">{{ score }} %</b>
        <span v-if="lost">{{ hosting ? 'Réseau perdu. C\'est ton téléphone qui mène la course, elle reprend dès son retour.' : 'L\'hôte a perdu le réseau. Ça reprend dès son retour.' }}</span>
        <span v-else>On compte les autres…</span>
      </template>
      <template v-else>
        <span>{{ riders.length > 1 ? 'Moyenne de ton écurie' : STABLE[horse]!.name }}</span>
        <b class="huge">{{ sprint.horses![horse] }} %</b>
        <span v-if="riders.length > 1" class="riders">
          <span v-for="rider in riders" :key="rider.id">{{ rider.name }} <strong>{{ rider.score === undefined ? 'absent' : `${rider.score} %` }}</strong></span>
        </span>
        <strong>{{ best }}</strong>
      </template>
    </span>
  </button>
</template>

<style scoped lang="scss">
.sprint {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  outline: 0;
  background: $ink;
  color: $paper;
  text-align: center;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: none;
  animation: rise 0.25s ease-out;

  &.tap { background: $tomato-dark; }
  &.result { background: $blue; }
}

@keyframes rise { from { transform: translateY(100%); } }

.fill { position: absolute; inset: 0; background: $tomato; transform-origin: bottom; transition: transform 0.1s; }
canvas { position: relative; flex: none; width: 100%; height: 36svh; }
.clock { position: relative; flex: none; height: 14px; background: $ink; }
.clock i { position: absolute; inset: 0; background: $sun; transform-origin: left; }

.text {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 12px $gutter;
  font-size: 18px;
  line-height: 1.35;
  text-wrap: balance;

  b { font: 400 clamp(34px, 10vw, 60px)/1 $font-display; }
  .huge { font-size: clamp(64px, 21vw, 130px); }
}

.tap:active .huge { transform: scale(0.95); }

.riders {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;

  span { padding: 4px 12px; border-radius: 99px; background: $ink; font-size: 16px; @include long-words; }
}
</style>
