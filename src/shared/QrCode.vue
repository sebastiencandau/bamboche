<script setup lang="ts">
import { encode } from 'uqr';
import { computed } from 'vue';

const props = defineProps<{ text: string; label: string }>();

const code = computed(() => encode(props.text, { border: 2 }));
const path = computed(() => code.value.data.flatMap((row, y) => row.flatMap((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : []))).join(''));
</script>

<template>
  <svg :viewBox="`0 0 ${code.size} ${code.size}`" role="img" :aria-label="label" shape-rendering="crispEdges">
    <path :d="path" fill="currentColor" />
  </svg>
</template>
