<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import PlayingCard from '../../components/PlayingCard.vue';
import { nameIn, penalty, scoreOf } from '../../wording';
import { groupStatus } from '../wording';
import type { PhaseEmits, PhaseProps } from './props';

const SUSPENSE_MS = 1200;
const BETWEEN_MS = 550;
const OUTCOMES = { true: 'Disait vrai !', liar: 'Mentait !', forgot: 'Mauvaise carte !' };

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const turned = ref(0);
const over = computed(() => turned.value > props.view.proofs.length);

onMounted(() => {
  for (let i = 0; i <= props.view.proofs.length; i++) {
    setTimeout(() => { turned.value = i + 1; if (i < props.view.proofs.length) buzz(40); }, SUSPENSE_MS + i * BETWEEN_MS);
  }
});

/** Qui prend quoi : l'accusé démasqué, ou la cible pour chaque accusation à tort. */
const bill = computed(() => {
  const times = new Map<string, number>();
  for (const { id, outcome } of props.view.proofs) {
    const loser = outcome === 'true' ? props.view.target! : id;
    times.set(loser, (times.get(loser) ?? 0) + 1);
  }
  return [...times].map(([id, count]) => {
    const amount = penalty(count * props.view.stakes * 2, props.view.settings.unit);
    return id === props.me ? `Tu prends ${amount}.` : `${name.value(id)} prend ${amount}.`;
  });
});

const { tap } = useTapGuard();
</script>

<template>
  <GameScreen :status="groupStatus(view)" :score="scoreOf(view, me)">
    <h2>{{ view.target === me ? 'Alors, qui mentait ?' : `${name(view.target)} avait vu juste ?` }}</h2>
    <ul :class="{ many: view.proofs.length > 3 }">
      <li v-for="(proof, i) in view.proofs" :key="proof.id">
        <PlayingCard :card="proof.card" :up="turned > i" />
        <strong>{{ proof.id === me ? 'Toi' : name(proof.id) }}</strong>
        <span :class="{ hidden: turned <= i }">{{ proof.card === null ? 'Rien à montrer' : OUTCOMES[proof.outcome] }}</span>
      </li>
    </ul>
    <p v-for="line in bill" :key="line" class="big" :class="{ hidden: !over }">{{ line }}</p>

    <template #controls>
      <button v-if="view.target === me" class="btn" :class="{ hidden: !over }" :disabled="!!move" @click="tap(() => emit('play', 'go'))">Continuer</button>
      <p v-else :class="{ hidden: !over }">{{ name(view.target) }} lance la suite.</p>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
ul {
  --w: clamp(72px, 22vw, 120px);

  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;

  &.many { --w: clamp(48px, 14vw, 80px); }
}

li { display: grid; justify-items: center; gap: 4px; font-size: 15px; }
strong { font-size: 17px; }
.hidden { visibility: hidden; }
</style>
