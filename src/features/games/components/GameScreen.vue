<script setup lang="ts">
/** Un écran de jeu : l'état en haut, la scène au milieu, l'action sous le pouce. */
defineProps<{ status: string; score?: string }>();
</script>

<template>
  <div class="screen">
    <p class="status"><span>{{ status }}</span><span v-if="score">{{ score }}</span></p>
    <div class="stage"><slot /></div>
    <div class="controls"><slot name="controls" /></div>
  </div>
</template>

<style scoped lang="scss">
.screen { display: flex; flex: 1; flex-direction: column; gap: 14px; }
.status { display: flex; justify-content: space-between; gap: 12px; margin: 0; font-size: 15px; font-weight: 700; }

.stage {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  text-align: center;

  :deep(p), :deep(h1), :deep(h2) { margin: 0; }
  :deep(h2) { font-size: clamp(26px, 7.5vw, 40px); }
  :deep(.big) { font-size: 20px; font-weight: 700; }
}

.controls {
  display: grid;
  gap: 10px;
  text-align: center;

  :deep(p) { margin: 0; }
  &:empty { display: none; }
}

@include short {
  .screen, .stage { gap: 8px; }
}
</style>
