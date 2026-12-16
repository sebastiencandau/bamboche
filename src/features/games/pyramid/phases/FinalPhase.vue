<script setup lang="ts">
import confetti from 'canvas-confetti';
import { computed, onMounted } from 'vue';
import GameScreen from '../GameScreen.vue';
import PlayingCard from '../PlayingCard.vue';
import ScoreList from '../ScoreList.vue';
import { listOf, nameIn, scoreOf } from '../wording';
import type { PhaseProps } from './props';

const props = defineProps<PhaseProps>();

const final = computed(() => props.view.final!);
const names = (ids: string[]) => listOf(ids.map(id => (id === props.me ? 'toi' : nameIn(props.view)(id)))).replace(/^toi/, 'Toi');

const title = computed(() => {
  const { winners } = final.value;
  if (winners.length === 1) return winners[0] === props.me ? 'Tu gagnes !' : `${names(winners)} gagne !`;
  return winners.length > 4 ? `${winners.length} gagnants ex æquo` : `${names(winners)} à égalité`;
});
const awards = computed(() => [
  { title: 'Meilleur menteur', ids: final.value.liars },
  { title: 'Plus naïf', ids: final.value.naive },
  { title: 'Meilleure mémoire', ids: final.value.memories },
].filter(award => award.ids.length && award.ids.length < props.view.players.length));

const errors = computed(() => (props.me ? final.value.errors[props.me] ?? 0 : 0));

onMounted(() => {
  confetti({
    particleCount: 160, spread: 100, origin: { y: 0.4 }, disableForReducedMotion: true,
    colors: ['#dd3226', '#2346d6', '#ffb3d1', '#fffdf8', '#2b1245'],
  });
});
</script>

<template>
  <GameScreen status="Fin de partie" :score="scoreOf(view, me)">
    <h1>{{ title }}</h1>
    <p>Le moins de {{ view.settings.unit === 'sip' ? 'gorgées' : 'points' }} l'emporte.</p>
    <ScoreList :view="view" :scores="view.total" :me="me" />
    <dl v-if="awards.length">
      <div v-for="award in awards" :key="award.title"><dt>{{ award.title }}</dt><dd>{{ names(award.ids) }}</dd></div>
    </dl>
    <template v-if="me">
      <p><strong>Ta main</strong> : {{ errors ? `${errors} erreur${errors > 1 ? 's' : ''}` : 'sans faute' }}</p>
      <div class="hand"><PlayingCard v-for="(card, i) in final.hands[me]" :key="i" :card="card" up /></div>
    </template>
    <template #controls>
      <p v-if="!hosting">L'hôte peut relancer une partie. <RouterLink to="/">Découvrir Bamboche</RouterLink></p>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.hand { --w: 56px; display: flex; gap: 8px; }

dl { display: grid; gap: 6px; width: 100%; margin: 0; }
dl div { display: flex; justify-content: space-between; gap: 12px; padding: 9px 14px; border-radius: 12px; background: $pink; text-align: left; }
dt { flex: none; }
dd { margin: 0; font-weight: 700; text-align: right; @include long-words; }
</style>
