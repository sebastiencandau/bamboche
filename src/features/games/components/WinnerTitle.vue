<script setup lang="ts">
import confetti from 'canvas-confetti';
import { computed, onMounted } from 'vue';
import type { Player } from '../common';
import { listOf, nameIn } from '../wording';

const props = defineProps<{ players: Player[]; winners: string[]; me?: string }>();

const title = computed(() => {
  const { winners, me } = props;
  if (winners.length > 4) return `${winners.length} gagnants ex æquo`;
  const names = listOf(winners.map(id => (id === me ? 'toi' : nameIn(props)(id)))).replace(/^toi/, 'Toi');
  if (winners.length > 1) return `${names} à égalité`;
  return winners[0] === me ? 'Tu gagnes !' : `${names} gagne !`;
});

onMounted(() => {
  confetti({
    particleCount: 160, spread: 100, origin: { y: 0.4 }, disableForReducedMotion: true,
    colors: ['#dd3226', '#2346d6', '#ffb3d1', '#fffdf8', '#2b1245'],
  });
});
</script>

<template>
  <h1>{{ title }}</h1>
</template>
