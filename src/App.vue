<script setup lang="ts">
import { openSession, useSession } from '@/core/session';
import SiteHeader from '@/shared/SiteHeader.vue';
import StateMessage from '@/shared/StateMessage.vue';

const { status } = useSession();
openSession();
</script>

<template>
  <SiteHeader v-if="!$route.meta.immersive" class="top" />

  <main class="main" :class="{ immersive: $route.meta.immersive }">
    <RouterView v-if="status === 'ready'" :key="String($route.params.id ?? $route.path)" />
    <StateMessage v-else-if="status === 'failed'" title="Panne de sono">
      Connexion impossible. Recharge la page pour réessayer.
    </StateMessage>
    <p v-else role="status">On installe les lampions…</p>
  </main>
</template>

<style scoped lang="scss">
.top {
  width: min(100%, $page-width);
  margin: 0 auto;
  padding: 11px $gutter 0;
}

.main {
  width: min(100%, $page-width);
  margin: 0 auto;
  padding: clamp(19px, 6vw, 47px) $gutter 64px;

  @include short { padding-top: 8px; }

  // Jeux : plein écran, sans menu
  &.immersive { padding-block: 14px 16px; }
}
</style>
