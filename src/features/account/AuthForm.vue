<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAction } from '@/shared/useAction';
import { accountError, resetPassword, signIn, signUp } from './account';

const MIN_PASSWORD = 8;

const creating = ref(false);
const email = ref('');
const password = ref('');
const info = ref('');
const { busy, message, run } = useAction();

const label = computed(() => (creating.value ? 'Créer mon compte' : 'Se connecter'));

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
    <h1>La fête, sans la prise de tête</h1>
    <p class="lead">
      Le lieu, les invités, le budget, le repas : tout au même endroit, et les invités votent pour trancher.
      Seul l'organisateur a besoin d'un compte. Tu es invité ? Ouvre le lien qu'on t'a envoyé.
    </p>

    <form class="card" @submit.prevent="submit">
      <h2>{{ creating ? 'Inscription' : 'Connexion' }}</h2>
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
      <div class="submit">
        <button class="btn" :disabled="busy">{{ label }}</button>
        <button v-if="!creating" type="button" class="btn-link" :disabled="busy" @click="reset">Mot de passe oublié ?</button>
      </div>
      <p v-if="message" class="error" role="alert">{{ message }}</p>
      <p v-if="info" class="info" role="status">{{ info }}</p>

      <p class="switch">
        {{ creating ? 'Déjà un compte ?' : 'Pas encore de compte ?' }}
        <button type="button" class="btn-link" @click="toggle">{{ creating ? 'Connecte-toi' : 'Inscris-toi' }}</button>
      </p>
    </form>
  </section>
</template>

<style scoped lang="scss">
.submit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 22px;
}

.switch {
  margin: 20px 0 0;
  padding-top: 12px;
  border-top: 2px solid rgba($ink, 0.12);
}
</style>
