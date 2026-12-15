<script setup lang="ts">
import AccountGate from '@/features/account/AccountGate.vue';
import MyParties from './components/MyParties.vue';
</script>

<template>
  <AccountGate v-slot="{ account }">
    <MyParties :key="account.uid" :owner="account.uid" />
  </AccountGate>
</template>
