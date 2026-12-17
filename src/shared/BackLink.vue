<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';

/** Retour au menu du dessus, pas à la page précédente : un lien partagé s'ouvre sans historique. */
defineProps<{ to: RouteLocationRaw }>();
</script>

<template>
  <RouterLink :to="to" class="back"><span aria-hidden="true">←</span> <slot /></RouterLink>
</template>

<style scoped lang="scss">
.back {
  display: block;
  width: fit-content;
  min-height: 44px;
  margin-bottom: 8px;
  padding: 10px 0;
  font-weight: 600;
  @include long-words;
}
</style>
