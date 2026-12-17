<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import { useAction } from './useAction';

interface Ticket {
  id: string;
  title: string;
  detail: string;
  to: RouteLocationRaw;
  past?: boolean;
}

/** Liste de billets d'entrée cliquables, supprimables sans avoir à les ouvrir. */
const props = defineProps<{
  tickets: Ticket[];
  remove: (id: string) => Promise<unknown>;
  warning: string; // ce qui disparaît avec
}>();

const { busy, message, run } = useAction();

function destroy({ id, title }: Ticket) {
  if (confirm(`Supprimer « ${title} » ? ${props.warning}`)) run(() => props.remove(id), 'Suppression impossible. Réessaie.');
}
</script>

<template>
  <ul v-if="tickets.length" class="tickets">
    <li v-for="ticket in tickets" :key="ticket.id">
      <RouterLink :to="ticket.to" class="ticket" :class="{ past: ticket.past }">
        <span class="title">{{ ticket.title }}</span>
        <span>{{ ticket.detail }}</span>
      </RouterLink>
      <button class="delete" :disabled="busy" :aria-label="`Supprimer ${ticket.title}`" @click="destroy(ticket)">✕</button>
    </li>
  </ul>
  <p v-if="message" class="error" role="alert">{{ message }}</p>
</template>

<style scoped lang="scss">
.tickets {
  display: grid;
  gap: 12px;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;

  li {
    position: relative;
    transition: transform 0.18s;
    @include hover { transform: rotate(-0.6deg) scale(1.01); }
  }
}

// Souche de couleur à gauche
.ticket {
  display: block;
  padding: 18px 60px 18px 36px;
  border-radius: $radius;
  background: linear-gradient(90deg, $tomato 16px, $paper 16px);
  text-decoration: none;

  &.past { background: linear-gradient(90deg, $ink 16px, $paper 16px); }
}

.delete {
  position: absolute;
  top: 50%;
  right: 6px;
  width: 48px;
  height: 48px;
  margin-top: -24px;
  border: 0;
  border-radius: 99px;
  background: none;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;

  @include hover { background: $pink; }
}

.title {
  display: block;
  margin-bottom: 4px;
  font: 400 23px/1.15 $font-display;
  @include long-words;
}
</style>
