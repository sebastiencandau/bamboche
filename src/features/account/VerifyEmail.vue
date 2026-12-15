<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useAction } from '@/shared/useAction';
import { accountError, refreshAccount, sendVerification } from './account';

defineProps<{ email: string }>();

const info = ref('');
const { busy, message, run } = useAction();

async function check() {
  info.value = '';
  if (await run(refreshAccount, accountError)) info.value = "Pas encore confirmé. Clique sur le lien reçu par e-mail.";
}

async function resend() {
  info.value = '';
  if (await run(sendVerification, accountError)) info.value = 'E-mail renvoyé.';
}

// En revenant de sa boîte mail, la page se débloque toute seule.
const onReturn = () => {
  if (document.visibilityState === 'visible') refreshAccount().catch(console.error);
};
onMounted(() => document.addEventListener('visibilitychange', onReturn));
onUnmounted(() => document.removeEventListener('visibilitychange', onReturn));
</script>

<template>
  <section>
    <h1>Confirme ton e-mail</h1>
    <p class="lead">
      On a envoyé un lien à <strong>{{ email }}</strong>. Clique dessus, puis reviens ici pour créer tes votes.
      Rien reçu ? Regarde dans les spams.
    </p>
    <div class="actions">
      <button class="btn" :disabled="busy" @click="check">C'est confirmé</button>
      <button class="btn-link" :disabled="busy" @click="resend">Renvoyer l'e-mail</button>
    </div>
    <p v-if="message" class="error" role="alert">{{ message }}</p>
    <p v-if="info" class="info" role="status">{{ info }}</p>
    <p class="wrong">Mauvaise adresse ? Déconnecte-toi et recrée un compte avec la bonne.</p>
  </section>
</template>

<style scoped lang="scss">
strong { overflow-wrap: anywhere; }
.wrong { margin-top: 28px; }
</style>
