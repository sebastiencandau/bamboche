<script setup lang="ts">
import { computed } from 'vue';
import GameScreen from '../../components/GameScreen.vue';
import ScoreList from '../../components/ScoreList.vue';
import { penalty, scoreOf } from '../../wording';
import { cardStatus } from '../wording';
import type { PhaseProps } from './props';

const props = defineProps<PhaseProps>();

const mine = computed(() => (props.me ? props.view.gain[props.me] ?? 0 : undefined));
const quiet = computed(() => Object.values(props.view.gain).every(amount => !amount));
</script>

<template>
  <GameScreen :status="cardStatus(view)" :score="scoreOf(view, me)">
    <h2>{{ quiet ? 'Tour pour rien' : mine ? `${penalty(mine, view.settings.unit)} pour toi` : mine === 0 ? 'Tu t\'en sors bien' : 'Bilan de la carte' }}</h2>
    <ScoreList v-if="!quiet" :players="view.players" :unit="view.settings.unit" :scores="view.gain" :me="me" worst-first />
    <template v-if="!hosting" #controls><p>L'hôte lance la suite.</p></template>
  </GameScreen>
</template>
