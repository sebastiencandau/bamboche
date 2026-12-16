<script setup lang="ts">
import { computed } from 'vue';
import { suitOf, valueOf } from './pyramid';
import { FACES, SUITS } from './wording';

/** Une carte, de dos tant que `card` est absente ou que `up` est faux. Sa taille suit la variable CSS `--w`. */
const props = defineProps<{ card?: number | null; up?: boolean }>();

const face = computed(() => (props.card === undefined || props.card === null ? undefined : {
  value: FACES[valueOf(props.card)], suit: SUITS[suitOf(props.card)], red: [1, 2].includes(suitOf(props.card)),
}));
</script>

<template>
  <span class="card-box" :class="{ up: up && face }">
    <span class="back" />
    <span class="front" :class="{ red: face?.red }">
      <template v-if="face">{{ face.value }}<small>{{ face.suit }}</small></template>
    </span>
  </span>
</template>

<style scoped lang="scss">
.card-box {
  position: relative;
  display: block;
  flex: none;
  width: var(--w, 62px);
  aspect-ratio: 5 / 7;
  perspective: 700px;
}

.back, .front {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  border-radius: calc(var(--w, 62px) * 0.12);
  backface-visibility: hidden;
  transition: transform 0.5s cubic-bezier(0.3, 1.4, 0.6, 1);
}

.back {
  border: calc(var(--w, 62px) * 0.07) solid $paper;
  background: $tomato;

  // Soleil en étoile, comme la pastille des duels
  &::after {
    content: '';
    width: calc(var(--w, 62px) * 0.4);
    aspect-ratio: 1;
    background: $sun;
    clip-path: $burst;
  }
}

.front {
  transform: rotateY(180deg);
  background: $paper;
  color: $ink;
  font: 400 calc(var(--w, 62px) * 0.46) / 1 $font-display;

  &.red { color: $tomato; }
  small { font: 400 calc(var(--w, 62px) * 0.36) / 1 $font-body; }
}

.up .front { transform: none; }
.up .back { transform: rotateY(-180deg); }
</style>
