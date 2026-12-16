<script setup lang="ts">
import { openSession, useSession } from '@/core/session';
import { account, signOut } from '@/features/account/account';
import StateMessage from '@/shared/StateMessage.vue';

const { status } = useSession();
openSession();
</script>

<template>
  <header v-if="!$route.meta.immersive" class="header">
    <RouterLink to="/" class="brand">Bamboche</RouterLink>
    <nav v-if="account" class="nav">
      <RouterLink :to="{ name: 'my-parties' }">Fêtes</RouterLink>
      <RouterLink :to="{ name: 'my-polls' }">Votes</RouterLink>
      <RouterLink :to="{ name: 'my-tables' }">Jeux</RouterLink>
      <button class="btn-link" @click="signOut">Déconnexion</button>
    </nav>
  </header>

  <main class="main" :class="{ immersive: $route.meta.immersive }">
    <RouterView v-if="status === 'ready'" :key="String($route.params.id ?? $route.path)" />
    <StateMessage v-else-if="status === 'failed'" title="Panne de sono">
      Connexion impossible. Recharge la page pour réessayer.
    </StateMessage>
    <p v-else role="status">On installe les lampions…</p>
  </main>
</template>

<style scoped lang="scss">
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 20px;
  width: min(100%, $page-width);
  margin: 0 auto;
  padding: 11px $gutter 0;
}

.brand {
  display: inline-block;
  padding: 9px 0;
  font: 400 26px/1 $font-display;
  color: $tomato-dark;
  text-decoration: none;
}

.nav {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 16px;

  a { padding: 10px 0; font-weight: 600; }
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
