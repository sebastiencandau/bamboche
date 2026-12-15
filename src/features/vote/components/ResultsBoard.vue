<script setup lang="ts">
import confetti from 'canvas-confetti';
import { computed, watch } from 'vue';
import { tally } from '../condorcet';
import type { Poll } from '../poll.service';
import DuelMatrix from './DuelMatrix.vue';

const props = defineProps<{ poll: Poll; ballots: string[] }>();

const result = computed(() => tally(props.poll.choices.length, props.ballots));
const podium = computed(() => result.value.ranking.slice(0, 3));
const others = computed(() => result.value.ranking.slice(3));
const finished = computed(() => !props.poll.open && props.ballots.length > 0);

const turnout = computed(() =>
  `${props.ballots.length} vote${props.ballots.length > 1 ? 's' : ''} sur ${props.poll.voters.length}`);

const verdict = computed(() => {
  const winners = result.value.ranking.filter(r => r.rank === 1).map(r => props.poll.choices[r.choice]!);
  return winners.length > 1
    ? `Égalité entre ${new Intl.ListFormat('fr').format(winners)}`
    : `${winners[0]} l'emporte !`;
});

const score = (duelsWon: number) => `${duelsWon} / ${props.poll.choices.length - 1}`;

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
          <span class="step">
            <b>{{ r.rank }}</b>
            <span>{{ score(r.duelsWon) }} duels</span>
          </span>
        </li>
      </TransitionGroup>

      <TransitionGroup v-if="others.length" name="rank" tag="ol" class="others">
        <li v-for="r in others" :key="r.choice">
          <b>{{ r.rank }}</b>
          <span class="name">{{ poll.choices[r.choice] }}</span>
          <span>{{ score(r.duelsWon) }} duels</span>
        </li>
      </TransitionGroup>

      <p v-if="!result.hasCondorcetWinner">
        Aucun choix ne bat tous les autres : le classement suit la méthode Schulze.
      </p>
      <DuelMatrix :choices="poll.choices" :tally="result" />
    </template>
  </section>
</template>

<style scoped lang="scss">
.podium, .others { margin: 0 0 20px; padding: 0; list-style: none; }

.podium {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  margin-top: 36px;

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
    font: 400 clamp(18px, 4.4vw, 30px)/1.12 $font-display;
    overflow-wrap: anywhere;
  }
}

.step {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  height: 100px;
  padding: 14px 6px;
  border-radius: 12px 12px 0 0;
  background: $ink;
  color: $paper;
  font-size: 15px;
  font-weight: 600;
  transition: height 0.4s;

  b { font: 400 40px/1 $font-display; }
}

.place-1 .step { height: 210px; background: $tomato; }
.place-1 .step b { font-size: 76px; }
.place-2 .step { height: 150px; background: $blue; }

.others li {
  display: flex;
  align-items: baseline;
  gap: 16px;
  padding: 14px 18px;
  background: $paper;

  &:first-child { border-radius: $radius $radius 0 0; }
  &:last-child { border-radius: 0 0 $radius $radius; }
  &:only-child { border-radius: $radius; }
  & + li { border-top: 2px solid $sun; }

  .name { flex: 1; min-width: 0; font-weight: 700; overflow-wrap: anywhere; }
}

.rank-move { transition: transform 0.5s; }
</style>
