<script setup lang="ts">
import { useRouter } from 'vue-router';
import AccountGate from '@/features/account/AccountGate.vue';
import { useAction } from '@/shared/useAction';
import PollForm from './components/PollForm.vue';
import { createPoll, type PollDraft } from './poll.service';

const router = useRouter();
const { busy, message, run } = useAction();

const create = (owner: string, draft: PollDraft) =>
  run(async () => {
    const id = await createPoll(owner, draft);
    await router.replace({ name: 'manage-poll', params: { id } });
  }, 'Création impossible. Réessaie.');
</script>

<template>
  <AccountGate v-slot="{ account }">
    <h1>Nouveau vote</h1>
    <PollForm :busy="busy" :error="message" @create="create(account.uid, $event)" />
  </AccountGate>
</template>
