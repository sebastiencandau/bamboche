<script setup lang="ts">
import { computed } from 'vue';
import GameAwards from '../../components/GameAwards.vue';
import GameScreen from '../../components/GameScreen.vue';
import PlayingCard from '../../components/PlayingCard.vue';
import ScoreList from '../../components/ScoreList.vue';
import WinnerTitle from '../../components/WinnerTitle.vue';
import { scoreOf } from '../../wording';
import type { PhaseProps } from './props';

const props = defineProps<PhaseProps>();

const final = computed(() => props.view.final!);
const errors = computed(() => (props.me ? final.value.errors[props.me] ?? 0 : 0));
const awards = computed(() => [
  { title: 'Meilleur menteur', ids: final.value.liars },
  { title: 'Plus naïf', ids: final.value.naive },
  { title: 'Meilleure mémoire', ids: final.value.memories },
]);
</script>

<template>
  <GameScreen status="Fin de partie" :score="scoreOf(view, me)">
    <WinnerTitle :players="view.players" :winners="final.winners" :me="me" />
    <p>Le moins de {{ view.settings.unit === 'sip' ? 'gorgées' : 'points' }} l'emporte.</p>
    <ScoreList :players="view.players" :unit="view.settings.unit" :scores="view.total" :me="me" />
    <GameAwards :players="view.players" :awards="awards" :me="me" />
    <template v-if="me">
      <p><strong>Ta main</strong> : {{ errors ? `${errors} erreur${errors > 1 ? 's' : ''}` : 'sans faute' }}</p>
      <div class="hand"><PlayingCard v-for="(card, i) in final.hands[me]" :key="i" :card="card" up /></div>
    </template>
    <template v-if="!hosting" #controls>
      <p>L'hôte peut relancer une partie. <RouterLink to="/">Découvrir Bamboche</RouterLink></p>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.hand { --w: 56px; display: flex; gap: 8px; }
</style>
