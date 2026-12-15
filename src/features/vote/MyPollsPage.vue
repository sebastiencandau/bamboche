<script setup lang="ts">
import AccountGate from '@/features/account/AccountGate.vue';
import MyPolls from './components/MyPolls.vue';
</script>

<template>
  <AccountGate v-slot="{ account }">
    <MyPolls :key="account.uid" :owner="account.uid" />
  </AccountGate>
</template>
