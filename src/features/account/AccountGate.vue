<script setup lang="ts">
/** N'affiche son contenu qu'à un organisateur connecté, à l'e-mail confirmé. */
import { account } from './account';
import AuthForm from './AuthForm.vue';
import VerifyEmail from './VerifyEmail.vue';
</script>

<template>
  <slot v-if="account?.verified" :account="account" />
  <VerifyEmail v-else-if="account" :email="account.email" />
  <AuthForm v-else-if="account === null" />
</template>
