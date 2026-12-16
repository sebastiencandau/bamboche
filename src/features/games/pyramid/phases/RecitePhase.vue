<script setup lang="ts">
import { ref } from 'vue';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import PlayingCard from '../../components/PlayingCard.vue';
import { FACES } from '../../cards';
import { penalty, scoreOf } from '../../wording';
import { HAND } from '../pyramid';
import type { PhaseEmits, PhaseProps } from './props';

defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const { tap, reset } = useTapGuard();
const guess = ref<number[]>([]);

const say = (value: number) => tap(() => {
  guess.value = [...guess.value, value];
  reset();
  if (guess.value.length === HAND) emit('play', guess.value.join(','));
});
const undo = () => tap(() => { guess.value = guess.value.slice(0, -1); });
</script>

<template>
  <GameScreen status="Dernière épreuve" :score="scoreOf(view, me)">
    <template v-if="me && !move && guess.length < 4">
      <h2>Ta carte numéro {{ guess.length + 1 }} ?</h2>
      <div class="hand">
        <span v-for="i in 4" :key="i" :class="{ now: i === guess.length + 1, said: i <= guess.length }">
          <b v-if="i <= guess.length">{{ FACES[guess[i - 1]!] }}</b>
          <PlayingCard v-else />
        </span>
      </div>
      <p>{{ penalty(2, view.settings.unit) }} par erreur.</p>
    </template>
    <template v-else>
      <h2>{{ me ? 'C\'est dit' : 'Chacun récite sa main' }}</h2>
      <p class="big">{{ view.done }} sur {{ view.players.length }} ont fini</p>
    </template>

    <template v-if="me && !move && guess.length < 4" #controls>
      <div class="values">
        <button v-for="(face, value) in FACES" :key="face" @click="say(value)">{{ face }}</button>
      </div>
      <button class="btn-link" :style="{ visibility: guess.length ? 'visible' : 'hidden' }" @click="undo">Corriger la précédente</button>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.hand {
  --w: clamp(54px, 16vw, 90px);

  display: flex;
  justify-content: center;
  gap: 10px;

  > span { opacity: 0.45; transition: transform 0.2s; }
  .now { opacity: 1; transform: scale(1.1); }

  .said {
    display: grid;
    place-items: center;
    width: var(--w);
    aspect-ratio: 5 / 7;
    border-radius: 8px;
    background: $paper;
    opacity: 1;
    font: 400 calc(var(--w) * 0.46)/1 $font-display;
  }
}

.values {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;

  button { min-height: 50px; padding: 0; border: 0; border-radius: 12px; background: $paper; font: 400 23px/1 $font-display; }

  @include short { grid-template-columns: repeat(13, 1fr); gap: 4px; }
}
</style>
