<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { buzz } from '@/shared/buzz';
import GameScreen from '../../components/GameScreen.vue';
import ScoreList from '../../components/ScoreList.vue';
import { nameIn, penalty, scoreOf } from '../../wording';
import ArrivalList from '../ArrivalList.vue';
import { ridersOf } from '../race';
import type { PhaseProps } from './props';

const props = defineProps<PhaseProps>();

const { unit } = props.view.settings;
const mine = computed(() => (props.me ? props.view.drinks[props.me]! : undefined));
const quiet = computed(() => Object.values(props.view.drinks).every(count => !count));
const stray = computed(() => !ridersOf(props.view.bets, props.view.order[0]!).length);
const gifts = computed(() => props.view.gifts.filter(gift => gift.to === props.me)
  .map(gift => `${nameIn(props.view)(gift.from)} t'en offre ${gift.count}.`).join(' '));

onMounted(() => { if (mine.value) buzz([80, 60, 80]); });
</script>

<template>
  <GameScreen :status="`Course ${view.round} sur ${view.settings.races}`" :score="scoreOf(view, me)">
    <h2>{{ mine ? `${penalty(mine, unit)} pour toi` : mine === 0 ? 'Rien pour toi, ouf' : 'Bilan de la course' }}</h2>
    <p v-if="gifts">{{ gifts }}</p>
    <p v-if="stray">Personne n'avait misé sur le gagnant : tournée générale.</p>
    <ScoreList v-if="!quiet" :players="view.players" :unit="unit" :scores="view.drinks" :me="me" worst-first />
    <ArrivalList :view="view" :me="me" />
    <template v-if="!hosting" #controls><p>L'hôte lance la suite.</p></template>
  </GameScreen>
</template>
