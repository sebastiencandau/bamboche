<script setup lang="ts">
import { ref } from 'vue';
import AdminGate from '@/shared/AdminGate.vue';
import PollForm from './components/PollForm.vue';
import { closePoll, launchPoll, type Poll } from './poll.service';
import { usePoll } from './usePoll';

const { poll, taken, remaining } = usePoll();
const error = ref('');
const formKey = ref(0); // change après un lancement pour repartir d'un formulaire vide

async function attempt(action: () => Promise<void>, failure: string) {
  error.value = '';
  try {
    await action();
    return true;
  } catch (e) {
    console.error(e);
    error.value = failure;
    return false;
  }
}

async function launch(draft: Pick<Poll, 'question' | 'choices' | 'voters'>) {
  if (poll.value && !confirm('Le vote actuel et ses résultats seront effacés. Continuer ?')) return;
  if (await attempt(() => launchPoll(draft, poll.value ?? null), 'Lancement impossible.')) formKey.value++;
}

function close() {
  if (confirm("Clore le vote ? C'est définitif.")) attempt(closePoll, 'Clôture impossible.');
}
</script>

<template>
  <AdminGate>
    <section v-if="poll" class="card current">
      <h2>{{ poll.question }}</h2>
      <template v-if="poll.open">
        <p v-if="taken">
          {{ remaining.length ? `Pas encore voté : ${remaining.map(v => v.name).join(', ')}.` : 'Tout le monde a voté.' }}
        </p>
        <button class="btn" @click="close">Clore le vote</button>
      </template>
      <p v-else>Ce vote est clos.</p>
    </section>

    <PollForm v-if="poll !== undefined" :key="formKey" @launch="launch" />
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </AdminGate>

  <p class="back"><RouterLink to="/vote">Retour au vote</RouterLink></p>
</template>

<style scoped lang="scss">
.current { margin-bottom: 20px; background: $pink; }
.back { margin: 40px 0 0; }
</style>
