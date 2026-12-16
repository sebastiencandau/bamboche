<script setup lang="ts">
import confetti from 'canvas-confetti';
import { computed, watch } from 'vue';
import { tally } from '../condorcet';
import type { Poll } from '../poll.service';
import DuelLadder from './DuelLadder.vue';
import DuelMatrix from './DuelMatrix.vue';
import VotingMethod from './VotingMethod.vue';

const props = defineProps<{ poll: Poll; ballots: string[] }>();

const result = computed(() => tally(props.poll.choices.length, props.ballots));
const podium = computed(() => result.value.ranking.slice(0, 3));
const finished = computed(() => !props.poll.open && props.ballots.length > 0);

const turnout = computed(() =>
  `${props.ballots.length} vote${props.ballots.length > 1 ? 's' : ''} sur ${props.poll.voters.length}`);

const verdict = computed(() => {
  const winners = result.value.ranking.filter(r => r.rank === 1).map(r => props.poll.choices[r.choice]!);
  return winners.length > 1
    ? `Égalité entre ${new Intl.ListFormat('fr').format(winners)}`
    : `${winners[0]} l'emporte !`;
});

watch(finished, done => {
  if (done) confetti({
    particleCount: 160, spread: 100, origin: { y: 0.4 }, disableForReducedMotion: true,
    colors: ['#dd3226', '#2346d6', '#ffb3d1', '#fffdf8', '#2b1245'],
  });
}, { immediate: true });
</script>

<template>
  <section>
    <template v-if="finished">
      <h1>{{ verdict }}</h1>
      <p class="lead">{{ poll.question }} Vote terminé, {{ turnout }}.</p>
    </template>
    <template v-else>
      <h1>{{ poll.question }}</h1>
      <p class="lead">{{ poll.open ? 'Classement en direct' : 'Vote terminé' }}, {{ turnout }}.</p>
    </template>

    <template v-if="ballots.length">
      <TransitionGroup name="rank" tag="ol" class="podium">
        <li v-for="r in podium" :key="r.choice" :class="`place-${r.rank}`">
          <span class="name">{{ poll.choices[r.choice] }}</span>
          <b class="step">{{ r.rank }}</b>
        </li>
      </TransitionGroup>

      <DuelLadder :choices="poll.choices" :tally="result" />
      <DuelMatrix :choices="poll.choices" :tally="result" />
      <VotingMethod />
    </template>
  </section>
</template>

<style scoped lang="scss">
.podium {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  margin: 36px 0 28px;
  padding: 0;
  list-style: none;

  li {
    flex: 1;
    min-width: 0;
    text-align: center;

    // Le premier au centre, comme sur un vrai podium
    &:nth-child(1) { order: 2; }
    &:nth-child(2) { order: 1; }
    &:nth-child(3) { order: 3; }
  }

  .name {
    display: block;
    padding: 0 4px 10px;
    font: 400 clamp(16px, 4.4vw, 30px)/1.12 $font-display;
    @include long-words;
  }
}

.step {
  display: block;
  height: 76px;
  padding: 14px 6px;
  border-radius: 12px 12px 0 0;
  background: $ink;
  color: $paper;
  font: 400 40px/1 $font-display;
  transition: height 0.4s;
}

.place-1 .step { height: 170px; background: $tomato; font-size: 76px; }
.place-2 .step { height: 118px; background: $blue; }

.rank-move { transition: transform 0.5s; }
</style>
