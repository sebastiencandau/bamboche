<script setup lang="ts">
import { computed, ref } from 'vue';
import { pairsOf } from '../condorcet';

const MAX_CHOICES = 10;

const emit = defineEmits<{ launch: [draft: { question: string; choices: string[]; voters: string[] }] }>();

const question = ref('');
const choicesText = ref('');
const votersText = ref('');

const lines = (text: string) => [...new Set(text.split('\n').map(line => line.trim()).filter(Boolean))];
const choices = computed(() => lines(choicesText.value));
const voters = computed(() => lines(votersText.value));
const valid = computed(() =>
  !!question.value.trim() && !!voters.value.length && choices.value.length >= 2 && choices.value.length <= MAX_CHOICES);

const submit = () =>
  emit('launch', { question: question.value.trim(), choices: choices.value, voters: voters.value });
</script>

<template>
  <form class="card" @submit.prevent="submit">
    <h2>Nouveau vote</h2>
    <label class="field">
      Question
      <input v-model="question" maxlength="200" placeholder="On fait la fête où ?" />
    </label>
    <div class="columns">
      <label class="field">
        Choix, un par ligne
        <textarea v-model="choicesText" rows="7" />
      </label>
      <label class="field">
        Votants, un nom par ligne
        <textarea v-model="votersText" rows="7" />
      </label>
    </div>
    <p>
      {{ choices.length }} choix (de 2 à {{ MAX_CHOICES }}), {{ voters.length }} votant(s) :
      {{ pairsOf(choices.length).length }} duel(s) chacun.
    </p>
    <button class="btn launch" :disabled="!valid">Lancer le vote</button>
  </form>
</template>

<style scoped lang="scss">
.columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 20px;

  @include phone { grid-template-columns: 1fr; }
}

.launch:disabled { cursor: not-allowed; }
</style>
