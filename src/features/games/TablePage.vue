<script setup lang="ts">
import { computed, onScopeDispose, onUnmounted, ref, shallowRef } from 'vue';
import { uid } from '@/core/session';
import { account } from '@/features/account/account';
import BackLink from '@/shared/BackLink.vue';
import SiteHeader from '@/shared/SiteHeader.vue';
import StateMessage from '@/shared/StateMessage.vue';
import { useWakeLock } from '@/shared/useWakeLock';
import { GAMES } from './catalog';
import type { Player } from './common';
import Lobby from './components/Lobby.vue';
import { deleteTable, isOver, type Table, watchPlayers, watchTable } from './game.service';

const props = defineProps<{ id: string }>();

const table = shallowRef<Table | null>();
const players = shallowRef<Player[]>();
const closed = ref(false); // supprimée sous nos yeux
onScopeDispose(watchTable(props.id, value => {
  closed.value = !value && !!table.value;
  // Les scores restent à l'écran des joueurs après la suppression de la table.
  if (value || !table.value || !isOver(table.value)) table.value = value;
}));
onScopeDispose(watchPlayers(props.id, value => (players.value = value)));
useWakeLock();

const me = uid();
const hosting = computed(() => !!table.value && !closed.value && table.value.owner === account.value?.uid);

// Pas dès la fin de la partie : l'hôte doit pouvoir rejouer, et un téléphone en veille recevoir les scores.
onUnmounted(() => {
  if (hosting.value && isOver(table.value!)) deleteTable(props.id).catch(console.error);
});
</script>

<template>
  <!-- Pas pendant la partie : un appui à côté ferait sortir, et l'hôte bloquerait toute la table. -->
  <template v-if="!table?.view">
    <SiteHeader class="top" />
    <BackLink v-if="hosting" :to="{ name: 'my-tables' }">Jeux</BackLink>
  </template>

  <StateMessage v-if="table === null && closed" title="Partie supprimée">
    L'hôte a supprimé cette partie. Demande-lui le lien de la prochaine.
  </StateMessage>
  <StateMessage v-else-if="table === null" title="Table introuvable">
    Cette partie n'existe pas ou a été supprimée. Vérifie le lien.
  </StateMessage>
  <template v-else-if="table && players">
    <component :is="GAMES[table.kind].table" v-if="table.view" :id="id" :view="table.view" :me="me" :hosting="hosting" :closed="closed" />
    <Lobby v-else :table="table" :players="players" :me="me" :hosting="hosting" />
  </template>
</template>

<style scoped lang="scss">
.top { margin-bottom: 12px; }
</style>
