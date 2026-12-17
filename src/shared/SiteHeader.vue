<script setup lang="ts">
import { account, signOut } from '@/features/account/account';
</script>

<template>
  <header class="header">
    <RouterLink to="/" class="brand">Bambol</RouterLink>
    <nav v-if="account" class="nav">
      <RouterLink :to="{ name: 'my-parties' }">Fêtes</RouterLink>
      <RouterLink :to="{ name: 'my-polls' }">Votes</RouterLink>
      <RouterLink :to="{ name: 'my-tables' }">Jeux</RouterLink>
      <button class="btn-link" @click="signOut">Déconnexion</button>
    </nav>
  </header>
</template>

<style scoped lang="scss">
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 20px;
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
</style>
