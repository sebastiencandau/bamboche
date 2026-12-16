<script setup lang="ts">
import { listOf, nameIn } from '../wording';
import HorseNumber from './HorseNumber.vue';
import { STABLE } from './horses';
import { PAYOUT, ridersOf, type View } from './race';

/** L'arrivée, avec les parieurs de chaque cheval et ce que vaut sa place. */
const props = defineProps<{ view: View; me?: string }>();

const EFFECT: Record<number, string> = { 2: 'donne double', 1: 'donne', 0: 'rien', [-1]: 'prend', [-2]: 'prend double' };
const riders = (horse: number) => ridersOf(props.view.bets, horse);
const names = (horse: number) => listOf(riders(horse).map(id => `${id === props.me ? 'toi' : nameIn(props.view)(id)} (${props.view.bets[id]!.stake})`));
</script>

<template>
  <ol>
    <li v-for="(horse, place) in view.order" :key="horse" :class="{ me: me && view.bets[me]?.horse === horse }">
      <HorseNumber :horse="horse" />
      <span class="who">{{ STABLE[horse]!.name }}<small>{{ names(horse) || 'sans parieur' }}</small></span>
      <span class="effect">{{ EFFECT[PAYOUT[place]!] }}</span>
    </li>
  </ol>
</template>

<style scoped lang="scss">
ol { display: grid; gap: 5px; width: 100%; margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 10px; padding: 6px 12px; border-radius: 12px; background: $paper; color: $ink; font-weight: 700; text-align: left; }
.me { background: $ink; color: $paper; }
.who { flex: 1; min-width: 0; line-height: 1.2; @include long-words; }
small { display: block; font-size: 14px; font-weight: 500; }
.effect { flex: none; font-size: 15px; font-weight: 600; }
</style>
