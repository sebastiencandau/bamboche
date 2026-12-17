<script setup lang="ts">
import AccountGate from '@/features/account/AccountGate.vue';
import BackLink from '@/shared/BackLink.vue';
import NewPoll from './components/NewPoll.vue';
</script>

<template>
  <AccountGate v-slot="{ account }">
    <BackLink v-if="$route.query.fete" :to="{ name: 'party', params: { id: String($route.query.fete) } }">Retour à la fête</BackLink>
    <BackLink v-else :to="{ name: 'my-polls' }">Mes votes</BackLink>
    <NewPoll :key="account.uid" :owner="account.uid" />
  </AccountGate>
</template>
