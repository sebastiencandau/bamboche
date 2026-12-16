<script setup lang="ts">
import { computed } from 'vue';
import PlayingCard from '../components/PlayingCard.vue';

/** Le tas : ses dernières cartes en éventail, la plus récente dessus, et combien il en contient. */
const props = defineProps<{ pile: number[] }>();

const SHOWN = 4;
const cards = computed(() => props.pile.map((card, index) => ({ card, index })).slice(-SHOWN));
</script>

<template>
  <div class="pile">
    <TransitionGroup v-if="cards.length" name="card" tag="div" class="cards">
      <PlayingCard v-for="{ card, index } in cards" :key="index" :card="card" up :style="{ '--tilt': `${(index % 3 - 1) * 4}deg` }" />
    </TransitionGroup>
    <div v-else class="empty" aria-hidden="true" />
    <p><strong>{{ pile.length }}</strong> {{ pile.length > 1 ? 'cartes' : 'carte' }} au tas</p>
  </div>
</template>

<style scoped lang="scss">
.pile {
  --w: clamp(64px, min(22vw, 15svh), 120px);

  display: grid;
  justify-items: center;
  gap: 10px;

  strong { font: 400 34px/1 $font-display; }
}

.cards {
  display: flex;

  > * { rotate: var(--tilt); }
  // Les deux dernières restent lisibles en entier : Inter et Exter portent sur elles.
  > *:not(:last-child) { margin-right: calc(var(--w) * -0.45); }
  > *:nth-last-child(2) { margin-right: 6px; }
}

.empty { width: var(--w); aspect-ratio: 5 / 7; border: 3px dashed rgba($ink, 0.4); border-radius: 10px; }

.card-enter-active { transition: transform 0.3s; }
.card-enter-from { transform: translateY(-40px); }
</style>
