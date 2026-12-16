<script setup lang="ts">
import type { Player, Unit } from '../common';
import { penalty } from '../wording';

/** Scores du plus petit au plus grand, ou l'inverse. */
const props = defineProps<{
  players: Player[];
  scores: Record<string, number>;
  unit: Unit;
  me?: string;
  worstFirst?: boolean;
}>();

const sorted = () => [...props.players]
  .filter(player => !props.worstFirst || props.scores[player.id])
  .sort((a, b) => (props.scores[a.id]! - props.scores[b.id]!) * (props.worstFirst ? -1 : 1));
</script>

<template>
  <ul>
    <li v-for="player in sorted()" :key="player.id" :class="{ me: player.id === me }">
      <span>{{ player.name }}</span><span class="amount">{{ penalty(scores[player.id]!, unit) }}</span>
    </li>
  </ul>
</template>

<style scoped lang="scss">
ul { display: grid; gap: 6px; width: 100%; margin: 0; padding: 0; list-style: none; }

li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 14px;
  border-radius: 12px;
  background: $paper;
  font-weight: 600;
  text-align: left;
  @include long-words;

  &.me { background: $ink; color: $paper; }
}

.amount { flex: none; }
</style>
