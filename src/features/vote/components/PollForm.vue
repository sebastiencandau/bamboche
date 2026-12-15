<script setup lang="ts">
import { computed, ref } from 'vue';
import { pairsOf } from '../condorcet';
import type { PollDraft } from '../poll.service';

// Limites aussi contrôlées par les règles Firebase
const MAX_CHOICES = 10;
const MAX_VOTERS = 100;

const props = defineProps<{ busy: boolean; error: string; initial?: PollDraft }>();
const emit = defineEmits<{ create: [draft: PollDraft] }>();

const question = ref(props.initial?.question ?? '');
const choicesText = ref(props.initial?.choices.join('\n') ?? '');
const votersText = ref(props.initial?.voters.join('\n') ?? '');

const lines = (text: string) => [...new Set(text.split('\n').map(line => line.trim()).filter(Boolean))];
const choices = computed(() => lines(choicesText.value));
const voters = computed(() => lines(votersText.value));
const valid = computed(() =>
  !!question.value.trim() && !!voters.value.length && choices.value.length >= 2 && choices.value.length <= MAX_CHOICES && voters.value.length <= MAX_VOTERS);

const submit = () =>
  emit('create', { question: question.value.trim(), choices: choices.value, voters: voters.value });
</script>

<template>
  <form class="card" @submit.prevent="submit">
    <label class="field">
      Question
      <input v-model="question" maxlength="200" placeholder="On fait la fête où ?" />
    </label>
    <div class="columns">
      <label class="field">
        Choix, un par ligne
        <textarea v-model="choicesText" rows="7" :placeholder="'Chez Tom\nUne péniche\nLa plage'" />
      </label>
      <label class="field">
        Votants, un nom par ligne
        <textarea v-model="votersText" rows="7" :placeholder="'Léa\nTom\nZoé'" />
      </label>
    </div>
    <p>
      {{ choices.length }} choix (de 2 à {{ MAX_CHOICES }}), {{ voters.length }} votant(s) :
      {{ pairsOf(choices.length).length }} duel(s) chacun.
    </p>
    <button class="btn" :class="{ invalid: !valid }" :disabled="!valid || busy">Créer le vote</button>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </form>
</template>

<style scoped lang="scss">
.columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 20px;

  @include phone { grid-template-columns: 1fr; }
}

.invalid { cursor: not-allowed; }
</style>
