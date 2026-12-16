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
const worst = computed(() => penalty(Math.max(...Object.values(props.view.worst)), props.view.settings.unit));
const awards = computed(() => [
  { title: 'Meilleur jockey', ids: final.value.jockeys },
  { title: 'Plus généreux', ids: final.value.generous },
  { title: `Pire course (${worst.value})`, ids: final.value.unlucky },
]);
</script>

<template>
  <GameScreen status="Fin de partie" :score="scoreOf(view, me)">
    <WinnerTitle :players="view.players" :winners="final.winners" :me="me" />
    <p>Le moins de {{ view.settings.unit === 'sip' ? 'gorgées' : 'points' }} l'emporte.</p>
    <ScoreList :players="view.players" :unit="view.settings.unit" :scores="view.total" :me="me" />
    <GameAwards :players="view.players" :awards="awards" :me="me" />
  </GameScreen>
</template>
