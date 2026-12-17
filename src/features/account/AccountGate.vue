<script setup lang="ts">
/** N'affiche son contenu qu'à un organisateur connecté, à l'e-mail confirmé. */
import { account } from './account';
import AuthForm from './AuthForm.vue';
import VerifyEmail from './VerifyEmail.vue';
</script>

<template>
  <slot v-if="account?.verified" :account="account" />
  <VerifyEmail v-else-if="account" :email="account.email" />
  <template v-else-if="account === null">
    <h1>Connecte-toi</h1>
    <p class="lead">Seul l'organisateur a besoin d'un compte. Tu es invité ? Ouvre le lien qu'on t'a envoyé.</p>
    <AuthForm />
  </template>
</template>
