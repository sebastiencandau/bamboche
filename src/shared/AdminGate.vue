<script setup lang="ts">
/** N'affiche son contenu qu'à l'admin, sinon demande le code. */
import { ref } from 'vue';
import { loginAdmin, useSession } from '@/core/session';

const { isAdmin } = useSession();
const code = ref('');
const refused = ref(false);

async function submit() {
  refused.value = false;
  try {
    await loginAdmin(code.value);
  } catch (error) {
    console.error(error);
    refused.value = true;
  }
}
</script>

<template>
  <slot v-if="isAdmin" />
  <form v-else class="card" @submit.prevent="submit">
    <h1>Côté organisation</h1>
    <label class="field">
      Code admin
      <input v-model="code" type="password" autocomplete="current-password" required />
    </label>
    <button class="btn">Entrer</button>
    <p v-if="refused" class="error" role="alert">Code refusé.</p>
  </form>
</template>
