<script setup lang="ts">
/** Trois duels à essayer, départagés par le vrai calcul. Rien n'est enregistré. */
import { computed, ref } from 'vue';
import { pairsOf, tally } from '@/features/vote/condorcet';
import DuelLadder from '@/features/vote/components/DuelLadder.vue';
import DuelRing from '@/features/vote/components/DuelRing.vue';

const CHOICES = ['Raclette', 'Tacos', 'Barbecue'];
const PAIRS = pairsOf(CHOICES.length);
// Quatre copains parfaitement partagés : c'est toujours le visiteur qui fait pencher la balance.
const FRIENDS = ['111', '222', '221', '112'];

const answers = ref('');
const pair = computed(() => PAIRS[answers.value.length]);
const result = computed(() => tally(CHOICES.length, [...FRIENDS, answers.value]));
const pick = (index: number) => { answers.value += index + 1; };
</script>

<template>
  <div class="teaser">
    <template v-if="pair">
      <p class="step">Essaie : duel {{ answers.length + 1 }} sur {{ PAIRS.length }}</p>
      <DuelRing :key="answers.length" :sides="pair.map(choice => CHOICES[choice]!)" @pick="pick" />
    </template>
    <template v-else>
      <p class="step">Quatre copains imaginaires étaient pile partagés. Ta voix a tout décidé.</p>
      <DuelLadder :choices="CHOICES" :tally="result" />
      <button class="btn" @click="answers = ''">Recommencer</button>
    </template>
  </div>
</template>

<style scoped lang="scss">
.step { margin-bottom: 12px; font-weight: 700; }
.teaser { --side: 190px; @include phone { --side: 130px; } }
</style>
