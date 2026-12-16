<script setup lang="ts">
import { computed } from 'vue';
import GameAwards from '../../components/GameAwards.vue';
import GameScreen from '../../components/GameScreen.vue';
import ScoreList from '../../components/ScoreList.vue';
import WinnerTitle from '../../components/WinnerTitle.vue';
import { penalty, scoreOf } from '../../wording';
import type { PhaseProps } from './props';

const props = defineProps<PhaseProps>();

const final = computed(() => props.view.final!);
const best = (tally: Record<string, number>) => Math.max(...Object.values(tally));
const awards = computed(() => [
  { title: `Plus gros tas pris (${penalty(best(props.view.worst), props.view.settings.unit)})`, ids: final.value.unlucky },
  { title: `Plus longue série (${best(props.view.streak)} cartes)`, ids: final.value.brave },
]);
</script>

<template>
  <GameScreen status="Fin de partie" :score="scoreOf(view, me)">
    <WinnerTitle :players="view.players" :winners="final.winners" :me="me" />
    <p>Le moins de {{ view.settings.unit === 'sip' ? 'gorgées' : 'points' }} l'emporte.</p>
    <ScoreList :players="view.players" :unit="view.settings.unit" :scores="view.total" :me="me" />
    <GameAwards :players="view.players" :awards="awards" :me="me" />
    <template v-if="!hosting" #controls>
      <p>L'hôte peut relancer une partie. <RouterLink to="/">Découvrir Bamboche</RouterLink></p>
    </template>
  </GameScreen>
</template>
