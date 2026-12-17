<script setup lang="ts">
/** Deux affiches face à face, une seule à toucher. */
defineProps<{ sides: string[] }>();
defineEmits<{ pick: [index: number] }>();
</script>

<template>
  <div class="ring">
    <button v-for="(side, index) in sides" :key="side" class="side" @click="$emit('pick', index)">{{ side }}</button>
    <span class="versus" aria-hidden="true">ou</span>
  </div>
</template>

<style scoped lang="scss">
.ring {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;

  @include phone { grid-template-columns: 1fr; }
}

.side {
  min-height: var(--side, clamp(130px, 40svh, 280px));
  padding: 16px 40px;
  border: 0;
  border-radius: $radius;
  color: $paper;
  font: 400 clamp(26px, 5vw, 40px)/1.12 $font-display;
  @include long-words;
  transition: transform 0.18s;

  &:nth-child(1) {
    background: $tomato;
    animation: from-left 0.28s ease-out;
    @include hover { transform: rotate(-1.5deg) scale(1.02); }
  }

  &:nth-child(2) {
    background: $blue;
    animation: from-right 0.28s ease-out;
    @include hover { transform: rotate(1.5deg) scale(1.02); }
  }

  @include phone { min-height: var(--side, clamp(100px, 23svh, 190px)); }
}

// Pastille en étoile entre les deux affiches
.versus {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  margin: auto;
  background: $sun;
  clip-path: $burst;
  font: 400 23px/1 $font-display;
  pointer-events: none;
}

@keyframes from-left { from { transform: translateX(-40px) rotate(-5deg); opacity: 0; } }
@keyframes from-right { from { transform: translateX(40px) rotate(5deg); opacity: 0; } }
</style>
