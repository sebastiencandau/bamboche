<script setup lang="ts">
import AccountGate from '@/features/account/AccountGate.vue';
import MyTables from './components/MyTables.vue';
</script>

<template>
  <AccountGate v-slot="{ account }">
    <MyTables :key="account.uid" :owner="account.uid" />
  </AccountGate>
</template>
