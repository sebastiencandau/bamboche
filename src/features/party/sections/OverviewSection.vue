<script setup lang="ts">
import { computed } from 'vue';
import BuntingBar from '@/shared/BuntingBar.vue';
import { useParty } from '../context';
import { nextSteps, type PollStates, type Section, tilesOf } from '../steps';

const { party, budget, polls } = useParty();

const states = computed<PollStates>(() => {
  const state = (poll?: { open: boolean }) => (poll ? (poll.open ? 'open' : 'closed') : undefined);
  return { place: state(polls.place.value), food: state(polls.food.value) };
});
const tiles = computed(() => tilesOf(party.value, budget.value, states.value));
const steps = computed(() => nextSteps(party.value, budget.value, states.value));

// Extras et courses sont facultatifs : ils ne comptent pas dans l'avancement.
const required = computed(() => tiles.value.filter(tile => tile.section !== 'extras' && tile.section !== 'shopping'));
const done = computed(() => required.value.filter(tile => tile.state === 'done').length);

const to = (section: Section) => ({ name: `party-${section}`, params: { id: party.value.id } });
</script>

<template>
  <BuntingBar :total="required.length" :lit="done" label="Avancement de la fête" />
  <h1>{{ party.name }}</h1>

  <RouterLink v-if="steps[0]" :to="to(steps[0].section)" class="next">
    <span class="label">La suite</span>
    {{ steps[0].text }}
  </RouterLink>
  <p v-else class="next ready"><span class="label">Tout est prêt</span> Il ne reste plus qu'à faire la fête.</p>

  <ul class="tiles">
    <li v-for="tile in tiles" :key="tile.section">
      <RouterLink :to="to(tile.section)" class="tile" :class="[tile.state, tile.section]">
        <span class="title">{{ tile.title }}</span>
        <span class="summary">{{ tile.summary }}</span>
        <span v-if="tile.detail" class="detail">{{ tile.detail }}</span>
      </RouterLink>
    </li>
  </ul>

  <details v-if="steps.length > 1" class="later">
    <summary>Et après ({{ steps.length - 1 }})</summary>
    <ul>
      <li v-for="step in steps.slice(1)" :key="step.text">
        <RouterLink :to="to(step.section)">{{ step.text }}</RouterLink>
      </li>
    </ul>
  </details>
</template>

<style scoped lang="scss">
.next {
  display: block;
  margin: 18px 0 24px;
  padding: 18px 22px;
  border-radius: $radius;
  background: $ink;
  color: $paper;
  font-size: 19px;
  font-weight: 600;
  text-decoration: none;
  @include long-words;
  @include hover { background: $tomato-dark; }

  .label { display: block; color: $sun; font: 400 18px/1.3 $font-display; }
  &.ready { background: $blue; }
}

.tiles {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;

  @media (max-width: 700px) { grid-template-columns: 1fr 1fr; }
  @media (max-width: 350px) { grid-template-columns: 1fr; }
}

// Vide : pointillés. Commencée : papier. Terminée : en couleur. La fête s'allume case par case.
.tile {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 148px;
  padding: 16px 18px;
  border: 3px solid transparent;
  border-radius: $radius;
  background: $paper;
  text-decoration: none;
  transition: transform 0.18s;
  @include long-words;
  @include hover { transform: rotate(-1deg) scale(1.02); }

  &.empty { border: 3px dashed rgba($ink, 0.45); background: none; }

  &.done { background: $blue; color: $paper; }
  &.done.place, &.done.budget { background: $tomato; }
  &.done.guests { background: $ink; }
}

.title { margin-bottom: auto; padding-bottom: 14px; font: 400 23px/1.1 $font-display; }
.summary { font-size: 18px; font-weight: 700; line-height: 1.25; hyphens: manual; }
.detail {
  display: -webkit-box;
  overflow: hidden;
  font-size: 15px;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.later {
  margin-top: 24px;

  summary { padding: 10px 0; font-weight: 700; cursor: pointer; }
  ul { margin: 0; padding: 0; list-style: none; }
  a { display: block; padding: 10px 0; }
}
</style>
