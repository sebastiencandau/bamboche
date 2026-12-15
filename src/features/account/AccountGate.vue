<script setup lang="ts">
/** N'affiche son contenu qu'à un organisateur connecté, sinon propose de se connecter. */
import { account } from './account';
import AuthForm from './AuthForm.vue';
</script>

<template>
  <slot v-if="account" :account="account" />
  <AuthForm v-else-if="account === null" />
</template>
