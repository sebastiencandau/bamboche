<script setup lang="ts">
import { onScopeDispose, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import TicketList from '@/shared/TicketList.vue';
import { useAction } from '@/shared/useAction';
import { createTable, type Table, watchMyTables } from '../game.service';

const props = defineProps<{ owner: string }>();

const router = useRouter();
const { busy, message, run } = useAction();
const tables = shallowRef<Table[]>();
const failed = ref(false);

onScopeDispose(watchMyTables(
  props.owner,
  value => (tables.value = value),
  error => {
    console.error(error);
    failed.value = true;
  },
));

const day = (time: number) => new Date(time).toLocaleString('fr', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

const tickets = (list: Table[]) => list.map(table => ({
  id: table.id,
  title: 'La Pyramide',
  detail: `${!table.view ? 'Prête à jouer' : table.view.phase === 'final' ? 'Terminée' : 'En cours'}, ouverte ${day(table.createdAt)}`,
  to: { name: 'table', params: { id: table.id } },
  past: table.view?.phase === 'final',
}));

const create = () => run(async () => {
  const id = await createTable(props.owner, { mode: 'slow', unit: 'sip', rows: 3 });
  await router.push({ name: 'table', params: { id } });
}, 'Création impossible. Réessaie.');
</script>

<template>
  <h1>Jeux</h1>
  <section class="card game">
    <h2>La Pyramide</h2>
    <p>Quatre cartes à retenir, des gorgées à distribuer, et le droit de mentir. Chacun joue sur son téléphone, de 2 à 30 joueurs.</p>
    <button class="btn" :disabled="busy" @click="create">Ouvrir une table</button>
    <p v-if="message" class="error" role="alert">{{ message }}</p>
  </section>
  <p v-if="failed" class="error" role="alert">Impossible de charger tes tables. Recharge la page.</p>
  <TicketList v-else-if="tables" :tickets="tickets(tables)" />
</template>

<style scoped lang="scss">
.game { margin-top: 20px; background: $pink; }
</style>
