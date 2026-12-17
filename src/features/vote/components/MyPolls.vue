<script setup lang="ts">
import { onScopeDispose, ref, shallowRef } from 'vue';
import TicketList from '@/shared/TicketList.vue';
import { deletePoll, type Poll, watchMyPolls } from '../poll.service';

const props = defineProps<{ owner: string }>();

const polls = shallowRef<Poll[]>();
const failed = ref(false);

onScopeDispose(watchMyPolls(
  props.owner,
  value => (polls.value = value),
  error => {
    console.error(error);
    failed.value = true;
  },
));

const date = (time: number) => new Date(time).toLocaleDateString('fr', { day: 'numeric', month: 'long' });

const tickets = (list: Poll[]) => list.map(poll => ({
  id: poll.id,
  title: poll.question,
  detail: `${poll.open ? 'En cours' : 'Terminé'}, créé le ${date(poll.createdAt)}`,
  to: { name: 'manage-poll', params: { id: poll.id } },
  past: !poll.open,
}));
</script>

<template>
  <h1>Mes votes</h1>
  <p v-if="failed" class="error" role="alert">Impossible de charger tes votes. Recharge la page.</p>

  <template v-else-if="polls">
    <p v-if="!polls.length" class="lead">Rien de prévu pour l'instant. Crée ton premier vote et partage son lien.</p>
    <RouterLink :to="{ name: 'new-poll' }" class="btn">Nouveau vote</RouterLink>

    <TicketList :tickets="tickets(polls)" :remove="deletePoll" warning="Ses bulletins seront effacés et le lien ne marchera plus." />
  </template>
</template>
