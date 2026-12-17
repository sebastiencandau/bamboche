<script setup lang="ts">
import { onScopeDispose, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import TicketList from '@/shared/TicketList.vue';
import { useAction } from '@/shared/useAction';
import { countdown, longDate } from '../format';
import { daysUntil, type Party } from '../party';
import { createParty, deleteParty, watchMyParties } from '../party.service';

const props = defineProps<{ owner: string }>();

const router = useRouter();
const { busy, message, run } = useAction();
const parties = shallowRef<Party[]>();
const failed = ref(false);
const name = ref('');

onScopeDispose(watchMyParties(
  props.owner,
  value => (parties.value = value),
  error => {
    console.error(error);
    failed.value = true;
  },
));

const tickets = (list: Party[]) => list.map(party => ({
  id: party.id,
  title: party.name,
  detail: party.date ? `${longDate(party.date)}, ${countdown(daysUntil(party.date))}` : 'Pas encore de date',
  to: { name: 'party', params: { id: party.id } },
  past: !!party.date && daysUntil(party.date) < 0,
}));

const create = () => run(async () => {
  const id = await createParty(props.owner, name.value.trim());
  await router.push({ name: 'party', params: { id } });
}, 'Création impossible. Réessaie.');
</script>

<template>
  <h1>Mes fêtes</h1>
  <p v-if="failed" class="error" role="alert">Impossible de charger tes fêtes. Recharge la page.</p>

  <template v-else-if="parties">
    <p v-if="!parties.length" class="lead">Donne-lui juste un nom. Le lieu, les invités et le reste viendront petit à petit.</p>
    <form class="card create" @submit.prevent="create">
      <label class="field">
        Nouvelle fête
        <input v-model="name" maxlength="100" placeholder="Les 30 ans de Léa" required />
      </label>
      <button class="btn" :disabled="busy || !name.trim()">C'est parti</button>
      <p v-if="message" class="error" role="alert">{{ message }}</p>
    </form>
    <TicketList :tickets="tickets(parties)" :remove="deleteParty" warning="Ses invités et son budget seront effacés. Ses votes resteront dans « Mes votes »." />
  </template>
</template>

<style scoped lang="scss">
.create { margin-top: 20px; }
</style>
