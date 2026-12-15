<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAction } from '@/shared/useAction';
import { accountError, resetPassword, signIn, signUp } from './account';

const MIN_PASSWORD = 8;

const creating = ref(true);
const email = ref('');
const password = ref('');
const info = ref('');
const { busy, message, run } = useAction();

const label = computed(() => (creating.value ? 'Créer mon compte' : 'Me connecter'));

function toggle() {
  creating.value = !creating.value;
  message.value = info.value = '';
}

function submit() {
  info.value = '';
  const action = creating.value ? signUp : signIn;
  run(() => action(email.value.trim(), password.value), error => {
    // Passe sur la connexion, où se trouve aussi « Mot de passe oublié ».
    if ((error as { code?: string }).code === 'auth/email-already-in-use') creating.value = false;
    return accountError(error);
  });
}

async function reset() {
  info.value = '';
  if (!email.value.trim()) {
    message.value = "Indique d'abord ton e-mail.";
    return;
  }
  if (await run(() => resetPassword(email.value.trim()), accountError))
    info.value = 'Si un compte existe avec cet e-mail, tu vas recevoir un lien. Pense aux spams.';
}
</script>

<template>
  <section>
    <h1>Fais voter tes potes</h1>
    <p class="lead">
      Propose tes choix, partage un lien, et le préféré de tous l'emporte.
      Seul l'organisateur a besoin d'un compte. Tu es invité ? Ouvre le lien qu'on t'a envoyé.
    </p>

    <form class="card" @submit.prevent="submit">
      <h2>{{ creating ? 'Nouveau compte' : 'Content de te revoir' }}</h2>
      <label class="field">
        E-mail
        <input v-model="email" type="email" autocomplete="email" required />
      </label>
      <label class="field">
        Mot de passe{{ creating ? ` (${MIN_PASSWORD} caractères minimum)` : '' }}
        <input
          v-model="password"
          type="password"
          :autocomplete="creating ? 'new-password' : 'current-password'"
          :minlength="creating ? MIN_PASSWORD : undefined"
          required
        />
      </label>
      <button class="btn" :disabled="busy">{{ label }}</button>
      <p v-if="message" class="error" role="alert">{{ message }}</p>
      <p v-if="info" class="info" role="status">{{ info }}</p>

      <div class="actions">
        <button type="button" class="btn-link" @click="toggle">
          {{ creating ? 'Me connecter ou mot de passe oublié' : 'Créer un compte' }}
        </button>
        <button v-if="!creating" type="button" class="btn-link" :disabled="busy" @click="reset">Mot de passe oublié</button>
      </div>
    </form>
  </section>
</template>
