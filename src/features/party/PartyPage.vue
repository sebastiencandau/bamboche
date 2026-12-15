<script setup lang="ts">
import AccountGate from '@/features/account/AccountGate.vue';
import PartyShell from './components/PartyShell.vue';

defineProps<{ id: string }>();
</script>

<template>
  <AccountGate v-slot="{ account }">
    <PartyShell :id="id" :key="account.uid" />
  </AccountGate>
</template>
