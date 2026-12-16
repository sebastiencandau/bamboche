<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import PlayingCard from '../../components/PlayingCard.vue';
import { listOf, nameIn, scoreOf } from '../../wording';
import { groupStatus, turnedCard } from '../wording';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const called = computed(() => !!props.me && props.view.accused.includes(props.me));
const searching = computed(() => props.view.accused.filter(id => !props.view.shown.includes(id) && !(id === props.me && props.move)).map(id => name.value(id)));

const { tap } = useTapGuard();
onMounted(() => { if (called.value) buzz([80, 50, 80]); });
</script>

<template>
  <GameScreen :status="groupStatus(view)" :score="scoreOf(view, me)">
    <template v-if="called">
      <h2>{{ name(view.target) }} t'accuse !</h2>
      <p class="big">{{ move ? 'Carte posée.' : `Montre ${turnedCard(view)}. Laquelle était-ce ?` }}</p>
      <div class="hand">
        <button
          v-for="i in 4" :key="i" :class="{ picked: move === String(i - 1) }" :disabled="!!move"
          :aria-label="`Carte ${i}`" @click="tap(() => emit('play', String(i - 1)))"
        >
          <PlayingCard />
        </button>
      </div>
    </template>
    <template v-else>
      <h2>{{ view.target === me ? 'Tu accuses' : `${name(view.target)} accuse` }} {{ listOf(view.accused.map(name)) }}</h2>
      <div class="hand"><PlayingCard v-for="i in 4" :key="i" /></div>
    </template>
    <p v-if="searching.length && (!called || move)" class="big">
      {{ listOf(searching) }} {{ searching.length > 1 ? 'cherchent leur carte' : 'cherche sa carte' }}…
    </p>
  </GameScreen>
</template>

<style scoped lang="scss">
.hand {
  --w: clamp(58px, 18vw, 100px);

  display: flex;
  justify-content: center;
  gap: 8px;

  button { padding: 0; border: 0; border-radius: 10px; background: none; transition: transform 0.3s, opacity 0.3s; }
  button:disabled:not(.picked) { opacity: 0.45; }
  .picked { transform: translateY(-12px); }
}
</style>
