<script setup lang="ts">
import { onMounted } from 'vue';
import { buzz } from '@/shared/buzz';
import GameScreen from '../../components/GameScreen.vue';
import { scoreOf } from '../../wording';
import { cardStatus } from '../wording';
import type { PhaseProps } from './props';

defineProps<PhaseProps>();
onMounted(() => buzz([60, 40, 160]));
</script>

<template>
  <GameScreen :status="cardStatus(view)" :score="scoreOf(view, me)">
    <p class="bim">Bim !</p>
    <p class="big">
      {{ view.hits ? `${view.hits} pénalité${view.hits > 1 ? 's viennent' : ' vient'} de tomber` : 'Personne n\'a osé' }}
    </p>
  </GameScreen>
</template>

<style scoped lang="scss">
.bim { color: $sun; font: 400 clamp(84px, 26vw, 170px)/1 $font-display; animation: bim 0.45s cubic-bezier(0.2, 1.8, 0.5, 1); }
@keyframes bim { from { scale: 0.2; rotate: -14deg; } }
</style>
