<script setup lang="ts">
import { STABLE } from './horses';

defineProps<{ horse: number }>();
</script>

<template>
  <span class="number" :style="{ background: STABLE[horse]!.silk, color: STABLE[horse]!.onSilk }">{{ horse + 1 }}</span>
</template>

<style scoped lang="scss">
.number { display: grid; flex: none; place-items: center; width: 30px; height: 30px; border: 2px solid $ink; border-radius: 9px; font: 400 17px/1 $font-display; }
</style>
