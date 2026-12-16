<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';

/** Liste de billets d'entrée cliquables. */
defineProps<{ tickets: { id: string; title: string; detail: string; to: RouteLocationRaw; past?: boolean }[] }>();
</script>

<template>
  <ul v-if="tickets.length" class="tickets">
    <li v-for="ticket in tickets" :key="ticket.id">
      <RouterLink :to="ticket.to" class="ticket" :class="{ past: ticket.past }">
        <span class="title">{{ ticket.title }}</span>
        <span>{{ ticket.detail }}</span>
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.tickets {
  display: grid;
  gap: 12px;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
}

// Souche de couleur à gauche
.ticket {
  display: block;
  padding: 18px 20px 18px 36px;
  border-radius: $radius;
  background: linear-gradient(90deg, $tomato 16px, $paper 16px);
  text-decoration: none;
  transition: transform 0.18s;

  &.past { background: linear-gradient(90deg, $ink 16px, $paper 16px); }
  @include hover { transform: rotate(-0.6deg) scale(1.01); }
}

.title {
  display: block;
  margin-bottom: 4px;
  font: 400 23px/1.15 $font-display;
  @include long-words;
}
</style>
