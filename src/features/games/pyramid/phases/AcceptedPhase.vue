<script setup lang="ts">
import { computed } from 'vue';
import GameScreen from '../../components/GameScreen.vue';
import { nameIn, penalty, scoreOf } from '../../wording';
import { groupStatus } from '../wording';
import type { PhaseProps } from './props';

const props = defineProps<PhaseProps>();

const amount = computed(() => penalty(props.view.stakes * props.view.attackers.length, props.view.settings.unit));
const verb = computed(() => (props.view.settings.unit === 'sip' ? ['bois', 'boit'] : ['prends', 'prend']));
</script>

<template>
  <GameScreen :status="groupStatus(view)" :score="scoreOf(view, me)">
    <h2>{{ view.target === me ? `Tu ${verb[0]}` : `${nameIn(view)(view.target)} ${verb[1]}` }} {{ amount }}</h2>
    <p class="big">Vérité ou mensonge ? On ne saura pas.</p>
  </GameScreen>
</template>
