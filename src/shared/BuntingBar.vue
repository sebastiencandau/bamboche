<script setup lang="ts">
/** Guirlande de fanions. Décorative par défaut, barre de progression si `label` est fourni. */
defineProps<{ total: number; lit: number; label?: string }>();
</script>

<template>
  <div
    class="bunting"
    :role="label ? 'progressbar' : undefined"
    :aria-hidden="label ? undefined : true"
    :aria-label="label"
    :aria-valuenow="label ? lit : undefined"
    :aria-valuemax="label ? total : undefined"
  >
    <i v-for="n in total" :key="n" :class="{ lit: n <= lit }" />
  </div>
</template>

<style scoped lang="scss">
.bunting {
  display: flex;
  justify-content: space-between;
  gap: clamp(1px, 0.6%, 6px);
  margin-bottom: clamp(14px, 3.5svh, 28px);
  border-top: 3px solid $ink;

  i {
    flex: 1;
    max-width: 72px;
    height: clamp(14px, min(5vw, 4.5svh), 34px);
    background: rgba($ink, 0.14);
    clip-path: polygon(0 0, 100% 0, 50% 100%);
    transform-origin: top;
    transition: background-color 0.2s;

    &.lit {
      background: $tomato;
      animation: sway 0.6s ease-out;

      &:nth-child(3n + 2) { background: $blue; }
      &:nth-child(3n) { background: $paper; }
    }
  }
}

@keyframes sway {
  0% { transform: rotate(0); }
  30% { transform: rotate(14deg); }
  65% { transform: rotate(-9deg); }
  100% { transform: rotate(0); }
}
</style>
