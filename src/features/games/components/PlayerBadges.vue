<script setup lang="ts">
import type { Player } from '../common';

/** Badges à toucher pour viser ou accuser. */
defineProps<{ players: Player[]; selected: string[]; detail?: string | ((id: string) => string) }>();
defineEmits<{ pick: [id: string] }>();
</script>

<template>
  <ul class="badges" :class="{ many: players.length > 9 }">
    <li v-for="player in players" :key="player.id">
      <button :aria-pressed="selected.includes(player.id)" @click="$emit('pick', player.id)">
        {{ player.name }}
        <small v-if="detail">{{ typeof detail === 'function' ? detail(player.id) : detail }}</small>
      </button>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.badges {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

li { flex: 1 1 30%; max-width: 180px; min-width: 0; }

button {
  --band: 16px;
  --color: #{$blue};

  width: 100%;
  min-height: 66px;
  padding: 24px 6px 8px;
  border: 0;
  border-radius: 12px;
  background: linear-gradient(var(--color) var(--band), $paper var(--band));
  color: $ink;
  font: 400 19px/1.1 $font-display;
  @include long-words;

  &[aria-pressed='true'] { background: $ink; color: $sun; }
  small { display: block; font: 600 14px/1.3 $font-body; }
}

li:nth-child(3n) button { --color: #{$tomato}; }
li:nth-child(3n + 1) button { --color: #{$ink}; }

// Grands groupes : tout doit tenir à l'écran pendant le décompte.
.many {
  gap: 6px;

  li { flex-basis: 22%; }
  button { --band: 8px; min-height: 48px; padding: 14px 2px 5px; font-size: 16px; }
}
</style>
