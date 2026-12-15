<script setup lang="ts">
import AccountGate from '@/features/account/AccountGate.vue';
import NewPoll from './components/NewPoll.vue';
</script>

<template>
  <AccountGate v-slot="{ account }">
    <NewPoll :key="account.uid" :owner="account.uid" />
  </AccountGate>
</template>
