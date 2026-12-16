<script setup lang="ts">
import PlayingCard from '../components/PlayingCard.vue';
import type { View } from './pyramid';

/** La pyramide entière, sommet en haut. `pending` laisse de dos la carte en train d'être retournée. */
const props = defineProps<{ view: View; pending?: boolean }>();

const start = (floor: number) => props.view.rows.slice(0, floor).reduce((sum, row) => sum + row.length, 0);
</script>

<template>
  <div class="pyramid" aria-hidden="true">
    <div v-for="(row, floor) in view.rows" :key="floor">
      <PlayingCard
        v-for="(card, i) in row"
        :key="i"
        :card="card"
        :up="!(pending && start(floor) + i === view.position)"
        :class="{ now: start(floor) + i === view.position }"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.pyramid {
  --w: clamp(22px, min(7vw, 5.4svh), 46px);

  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  gap: 4px;

  div { display: flex; gap: 4px; }
}

.now { border-radius: 5px; outline: 3px solid $ink; outline-offset: 1px; }
</style>
