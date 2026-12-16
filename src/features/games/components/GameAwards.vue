<script setup lang="ts">
import { computed } from 'vue';
import type { Player } from '../common';
import { listOf, nameIn } from '../wording';

/** Titres de fin de partie. Un titre partagé par toute la table ne veut rien dire : il n'est pas affiché. */
const props = defineProps<{ players: Player[]; awards: { title: string; ids: string[] }[]; me?: string }>();

const shown = computed(() => props.awards.filter(award => award.ids.length && award.ids.length < props.players.length));
const names = (ids: string[]) => listOf(ids.map(id => (id === props.me ? 'toi' : nameIn(props)(id)))).replace(/^toi/, 'Toi');
</script>

<template>
  <dl v-if="shown.length">
    <div v-for="award in shown" :key="award.title"><dt>{{ award.title }}</dt><dd>{{ names(award.ids) }}</dd></div>
  </dl>
</template>

<style scoped lang="scss">
dl { display: grid; gap: 6px; width: 100%; margin: 0; }
div { display: flex; justify-content: space-between; gap: 12px; padding: 9px 14px; border-radius: 12px; background: $pink; text-align: left; }
dt { flex: none; }
dd { margin: 0; font-weight: 700; text-align: right; @include long-words; }
</style>
