<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { guestsOf, optionsOf, type Votable } from '@/features/party/party';
import { getParty } from '@/features/party/party.service';
import { useAction } from '@/shared/useAction';
import { createPoll, type PollDraft } from '../poll.service';
import PollForm from './PollForm.vue';

const props = defineProps<{ owner: string }>();

const route = useRoute();
const router = useRouter();
const { busy, message, run } = useAction();

// Depuis une fête, le formulaire arrive prérempli avec ses pistes et ses invités.
const partyId = route.query.fete as string | undefined;
const category: Votable = route.query.pour === 'place' ? 'place' : 'food';
const initial = shallowRef<PollDraft>();
const ready = ref(!partyId);

onMounted(async () => {
  if (!partyId) return;
  try {
    const party = await getParty(partyId);
    initial.value = {
      question: category === 'place' ? 'On fait la fête où ?' : 'On mange quoi ?',
      choices: optionsOf(party, category).map(option => option.name),
      voters: guestsOf(party, 'yes', 'maybe').map(guest => guest.name),
    };
  } catch (error) {
    console.error(error); // formulaire vide, à remplir à la main
  }
  ready.value = true;
});

const create = (draft: PollDraft) =>
  run(async () => {
    const id = await createPoll(props.owner, draft, partyId && `parties/${partyId}/polls/${category}`);
    await router.replace({ name: 'manage-poll', params: { id }, query: partyId ? { fete: partyId } : {} });
  }, 'Création impossible. Réessaie.');
</script>

<template>
  <h1>Nouveau vote</h1>
  <p v-if="initial" class="lead">Tout est prérempli depuis ta fête. Retire les noms qui ne doivent pas voter, si c'est une surprise par exemple.</p>
  <PollForm v-if="ready" :initial="initial" :busy="busy" :error="message" @create="create" />
</template>
