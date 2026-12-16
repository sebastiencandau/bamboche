<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useTapGuard } from '@/shared/useTapGuard';
import CountDown from '../../components/CountDown.vue';
import GameScreen from '../../components/GameScreen.vue';
import PlayingCard from '../../components/PlayingCard.vue';
import type { PhaseEmits, PhaseProps } from './props';

defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const { tap } = useTapGuard();
const dealt = ref(false);
onMounted(() => setTimeout(() => (dealt.value = true), 200));
</script>

<template>
  <GameScreen status="Ta main">
    <template v-if="me">
      <h2>{{ move ? 'C\'est parti' : 'Retiens-les bien' }}</h2>
      <div class="hand">
        <PlayingCard v-for="i in 4" :key="i" :card="hand[i - 1]" :up="dealt && !move" :style="{ transitionDelay: `${i * 100}ms` }" />
      </div>
      <p>{{ move ? 'On attend que les autres aient retenu les leurs.' : 'L\'ordre compte : si on t\'accuse, il faudra montrer la bonne.' }}</p>
    </template>
    <template v-else>
      <h2>Silence, ils mémorisent</h2>
      <p>Chacun a quelques secondes pour retenir ses 4 cartes.</p>
    </template>
    <template #controls>
      <CountDown v-if="view.endsAt" :ends-at="view.endsAt" :seconds="10" />
      <button v-if="me && !move" class="btn" @click="tap(() => emit('play', 'ok'))">C'est dans la tête</button>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.hand { --w: clamp(58px, 18vw, 100px); display: flex; justify-content: center; gap: 8px; }
</style>
