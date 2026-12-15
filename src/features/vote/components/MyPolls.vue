<script setup lang="ts">
import { onScopeDispose, ref, shallowRef } from 'vue';
import { type Poll, watchMyPolls } from '../poll.service';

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
</script>

<template>
  <h1>Mes votes</h1>
  <p v-if="failed" class="error" role="alert">Impossible de charger tes votes. Recharge la page.</p>

  <template v-else-if="polls">
    <p v-if="!polls.length" class="lead">Rien de prévu pour l'instant. Crée ton premier vote et partage son lien.</p>
    <RouterLink :to="{ name: 'new-poll' }" class="btn">Nouveau vote</RouterLink>

    <ul v-if="polls.length" class="polls">
      <li v-for="poll in polls" :key="poll.id">
        <RouterLink :to="{ name: 'manage-poll', params: { id: poll.id } }" class="poll" :class="{ closed: !poll.open }">
          <span class="question">{{ poll.question }}</span>
          <span>{{ poll.open ? 'En cours' : 'Terminé' }}, créé le {{ date(poll.createdAt) }}</span>
        </RouterLink>
      </li>
    </ul>
  </template>
</template>

<style scoped lang="scss">
.polls {
  display: grid;
  gap: 12px;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
}

// Billet d'entrée : souche de couleur à gauche
.poll {
  display: block;
  padding: 18px 20px 18px 36px;
  border-radius: $radius;
  background: linear-gradient(90deg, $tomato 16px, $paper 16px);
  text-decoration: none;
  transition: transform 0.18s;

  &.closed { background: linear-gradient(90deg, $ink 16px, $paper 16px); }
  @include hover { transform: rotate(-0.6deg) scale(1.01); }
}

.question {
  display: block;
  margin-bottom: 4px;
  font: 400 23px/1.15 $font-display;
  @include long-words;
}
</style>
