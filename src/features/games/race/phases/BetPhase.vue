<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import GameScreen from '../../components/GameScreen.vue';
import { penalty, scoreOf } from '../../wording';
import HorseNumber from '../HorseNumber.vue';
import { STABLE } from '../horses';
import { drawPortrait } from '../scene';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const horse = ref(Math.floor(Math.random() * STABLE.length)); // au hasard, pour ne pas envoyer tout le monde sur le premier
const stake = ref(Math.ceil(props.view.settings.max / 2));
const bet = computed(() => `${horse.value}:${stake.value}`);
// Page rechargée : on retrouve le pari déjà posé.
watch(() => props.move, move => { if (move) [horse.value, stake.value] = move.split(':').map(Number) as [number, number]; });
const both = computed(() => penalty(stake.value * 2, props.view.settings.unit));

const canvas = ref<HTMLCanvasElement>();
let frame = 0;
onMounted(() => {
  const ctx = canvas.value!.getContext('2d')!;
  const draw = (time: number) => {
    drawPortrait(ctx, horse.value, time * 0.32);
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
});
onUnmounted(() => cancelAnimationFrame(frame));
</script>

<template>
  <GameScreen :status="`Course ${view.round} sur ${view.settings.races}`" :score="scoreOf(view, me)">
    <h2>{{ me ? 'Ton cheval ?' : 'Les paris sont ouverts' }}</h2>
    <canvas ref="canvas" aria-hidden="true" />
    <div v-if="me" class="horses">
      <button v-for="(entry, i) in STABLE" :key="i" :aria-pressed="horse === i" @click="horse = i">
        <HorseNumber :horse="i" />
        <span>{{ entry.name }}<small>{{ entry.pitch }}</small></span>
      </button>
    </div>

    <template #controls>
      <template v-if="me">
        <p><strong>Ta mise.</strong> Premier, tu donnes {{ both }}. Dernier, tu les prends.</p>
        <div class="stakes">
          <button v-for="n in view.settings.max" :key="n" :aria-pressed="stake === n" :aria-label="`Miser ${n}`" @click="stake = n">{{ n }}</button>
        </div>
        <button class="btn" :disabled="move === bet" @click="emit('play', bet)">
          {{ move === bet ? 'Pari posé' : move ? 'Changer mon pari' : 'Je mise' }}
        </button>
      </template>
      <p class="count">{{ view.done }} sur {{ view.players.length }} ont misé</p>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
canvas { display: block; flex: none; width: 100%; height: clamp(92px, 17svh, 150px); border-radius: $radius; }

.horses {
  display: grid;
  gap: 5px;
  width: 100%;

  button {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 46px;
    padding: 2px 12px;
    border: 3px solid transparent;
    border-radius: 14px;
    background: $paper;
    font-weight: 700;
    line-height: 1.15;
    text-align: left;
    cursor: pointer;

    &[aria-pressed='true'] { border-color: $ink; background: $pink; }
  }

  small { display: block; font-size: 14px; font-weight: 500; }
}

.stakes {
  display: flex;
  gap: 7px;

  button {
    flex: 1;
    min-height: 46px;
    border: 2px solid $ink;
    border-radius: 14px;
    background: none;
    font: 400 21px/1 $font-display;
    cursor: pointer;

    &[aria-pressed='true'] { background: $ink; color: $paper; }
  }
}

.count { font-size: 15px; }
</style>
