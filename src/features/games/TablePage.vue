<script setup lang="ts">
import { computed, onScopeDispose, shallowRef } from 'vue';
import { uid } from '@/core/session';
import { account } from '@/features/account/account';
import StateMessage from '@/shared/StateMessage.vue';
import { useWakeLock } from '@/shared/useWakeLock';
import Lobby from './components/Lobby.vue';
import { type Table, watchPlayers, watchTable } from './game.service';
import PyramidTable from './pyramid/PyramidTable.vue';
import type { Player } from './pyramid/pyramid';

const props = defineProps<{ id: string }>();

const table = shallowRef<Table | null>();
const players = shallowRef<Player[]>();
onScopeDispose(watchTable(props.id, value => (table.value = value)));
onScopeDispose(watchPlayers(props.id, value => (players.value = value)));
useWakeLock();

const me = uid();
const hosting = computed(() => !!table.value && table.value.owner === account.value?.uid);
</script>

<template>
  <StateMessage v-if="table === null" title="Table introuvable">
    Cette partie n'existe pas ou a été supprimée. Vérifie le lien.
  </StateMessage>
  <template v-else-if="table && players">
    <PyramidTable v-if="table.view" :id="id" :view="table.view" :me="me" :hosting="hosting" />
    <Lobby v-else :table="table" :players="players" :me="me" :hosting="hosting" />
  </template>
</template>
