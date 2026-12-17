<script setup lang="ts">
import { useRouter } from 'vue-router';
import AccountGate from '@/features/account/AccountGate.vue';
import BackLink from '@/shared/BackLink.vue';
import ShareLink from '@/shared/ShareLink.vue';
import StateMessage from '@/shared/StateMessage.vue';
import { useAction } from '@/shared/useAction';
import { closePoll, deletePoll } from './poll.service';
import { usePoll } from './usePoll';

const props = defineProps<{ id: string }>();

const router = useRouter();
const { poll, taken, remaining } = usePoll(props.id);
const { busy, message, run } = useAction();

function close() {
  if (confirm("Clore le vote ? C'est définitif.")) run(() => closePoll(props.id), 'Clôture impossible. Réessaie.');
}

function destroy() {
  if (!confirm('Supprimer ce vote et tous ses bulletins ? Le lien ne marchera plus.')) return;
  run(async () => {
    await deletePoll(props.id);
    await router.replace({ name: 'my-polls' });
  }, 'Suppression impossible. Réessaie.');
}
</script>

<template>
  <AccountGate v-slot="{ account }">
    <BackLink v-if="$route.query.fete" :to="{ name: 'party', params: { id: String($route.query.fete) } }">Retour à la fête</BackLink>
    <BackLink v-else :to="{ name: 'my-polls' }">Mes votes</BackLink>
    <template v-if="poll && poll.owner === account.uid">
      <h1>{{ poll.question }}</h1>

      <template v-if="poll.open">
        <p class="lead">Envoie ce lien aux participants. Pas besoin de compte pour voter.</p>
        <ShareLink :to="{ name: 'vote', params: { id } }" :title="poll.question" />
      </template>
      <p v-else class="lead">Ce vote est terminé.</p>

      <section v-if="taken" class="card turnout">
        <h2>{{ poll.voters.length - remaining.length }} sur {{ poll.voters.length }} ont voté</h2>
        <ul>
          <li v-for="(name, index) in poll.voters" :key="index" :class="{ done: taken[index] }">
            {{ name }}<span class="sr-only">{{ taken[index] ? ', a voté' : ', pas encore voté' }}</span>
          </li>
        </ul>
      </section>

      <div class="actions">
        <RouterLink :to="{ name: 'vote', params: { id }, query: $route.query }" class="btn">{{ poll.open ? 'Voter ou voir le classement' : 'Voir le résultat' }}</RouterLink>
        <button v-if="poll.open" class="btn-link" :disabled="busy" @click="close">Clore le vote</button>
        <button class="btn-link" :disabled="busy" @click="destroy">Supprimer</button>
      </div>
      <p v-if="message" class="error" role="alert">{{ message }}</p>
    </template>

    <StateMessage v-else-if="poll !== undefined" title="Pas sur la liste">
      Ce vote n'existe pas, ou il appartient à un autre compte.
    </StateMessage>
  </AccountGate>
</template>

<style scoped lang="scss">
.turnout {
  margin-top: 20px;

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding: 6px 14px;
    border: 2px dashed rgba($ink, 0.45);
    border-radius: 99px;
    font-weight: 600;
    @include long-words;
  }

  .done { border: 2px solid $blue; background: $blue; color: $paper; }
}
</style>
