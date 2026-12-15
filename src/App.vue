<script setup lang="ts">
import { openSession, useSession } from '@/core/session';
import StateMessage from '@/shared/StateMessage.vue';

const { status } = useSession();
openSession();
</script>

<template>
  <header class="header">
    <RouterLink to="/" class="brand">Bamboche</RouterLink>
  </header>

  <main class="main">
    <RouterView v-if="status === 'ready'" />
    <StateMessage v-else-if="status === 'failed'" title="Panne de sono">
      Connexion impossible. Recharge la page pour réessayer.
    </StateMessage>
    <p v-else role="status">On installe les lampions…</p>
  </main>
</template>

<style scoped lang="scss">
.header {
  width: min(100%, $page-width);
  margin: 0 auto;
  padding: 20px $gutter 0;
}

.brand {
  font: 400 26px/1 $font-display;
  color: $tomato-dark;
  text-decoration: none;
}

.main {
  width: min(100%, $page-width);
  margin: 0 auto;
  padding: clamp(28px, 6vw, 56px) $gutter 80px;
}
</style>
