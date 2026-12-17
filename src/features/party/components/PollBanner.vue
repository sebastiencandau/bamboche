<script setup lang="ts">
import { computed } from 'vue';
import { useParty } from '../context';
import { plural } from '../format';
import type { Option, Votable } from '../party';

const props = defineProps<{ category: Votable; options: Option[]; chosen: boolean }>();
defineEmits<{ choose: [name: string] }>();

const { party, polls } = useParty();
const poll = computed(() => polls[props.category].value);

const names = computed(() => new Set(props.options.map(option => option.name)));
const canVote = computed(() => names.value.size >= 2 && names.value.size <= 10);
const query = computed(() => ({ fete: party.value.id, pour: props.category }));
</script>

<template>
  <section v-if="poll" class="card poll">
    <template v-if="poll.open">
      <h2>Vote en cours</h2>
      <p>{{ poll.votes }} sur {{ poll.voters }} ont voté.</p>
      <RouterLink :to="{ name: 'manage-poll', params: { id: poll.id }, query: { fete: party.id } }" class="btn">Lien et suivi du vote</RouterLink>
    </template>
    <template v-else>
      <h2 v-if="poll.winners.length">{{ poll.winners.length > 1 ? 'Égalité' : 'Les invités ont tranché' }}</h2>
      <h2 v-else>Vote clos sans bulletin</h2>
      <p>{{ plural(poll.votes, 'vote') }} sur {{ poll.voters }}.</p>
      <div class="winners">
        <template v-if="!chosen">
          <button v-for="name in poll.winners.filter(n => names.has(n))" :key="name" class="btn" @click="$emit('choose', name)">Retenir « {{ name }} »</button>
        </template>
        <p v-else class="names">{{ poll.winners.join(', ') }}</p>
        <RouterLink :to="{ name: 'vote', params: { id: poll.id }, query: { fete: party.id } }" class="plain">Voir le podium</RouterLink>
        <RouterLink v-if="canVote" :to="{ name: 'new-poll', query }" class="plain">Relancer un vote</RouterLink>
      </div>
    </template>
  </section>

  <section v-else-if="!chosen && options.length > 1" class="card poll">
    <h2>Pas d'accord ?</h2>
    <p v-if="canVote">Fais voter les invités entre tes {{ names.size }} pistes. Les prix ne leur sont pas montrés.</p>
    <p v-else>Il faut entre 2 et 10 pistes de noms différents pour lancer un vote.</p>
    <RouterLink v-if="canVote" :to="{ name: 'new-poll', query }" class="btn">Préparer le vote</RouterLink>
  </section>
</template>

<style scoped lang="scss">
.poll { margin-bottom: 20px; background: $pink; }
.winners { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px; }
.names { width: 100%; margin: 0; font-weight: 700; @include long-words; }
.plain { padding: 10px 0; font-weight: 600; }
</style>
