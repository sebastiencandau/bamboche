<script setup lang="ts">
import { computed } from 'vue';
import { type Gap, gapsOf, type Tally } from '../condorcet';

/** Le classement complet, où chaque marche porte le duel qui la justifie. */
const props = defineProps<{ choices: string[]; tally: Tally }>();

const steps = computed(() => {
  const gaps = gapsOf(props.tally);
  return props.tally.ranking.map((ranked, i) => ({ ...ranked, name: props.choices[ranked.choice]!, gap: gaps[i] }));
});

/** Pourquoi le premier est premier. Sans objet s'ils sont plusieurs. */
const reason = computed(() => {
  const [first, second] = props.tally.ranking;
  if (!first || second?.rank === 1) return undefined;
  if (first.won === props.choices.length - 1) return 'Gagne tous ses duels';
  return first.lost ? `En tête malgré ${first.lost > 1 ? `${first.lost} duels perdus` : 'un duel perdu'}` : 'Ne perd aucun duel';
});

function explain(gap: Gap, next: string) {
  switch (gap.kind) {
    case 'won': return `contre ${next}`;
    case 'draw': return 'départagés par les autres duels';
    case 'level': return gap.votes === gap.against ? 'ex æquo' : `contre ${next}, mais ex æquo au total`;
    case 'reversed': return `contre ${next}, mais devant grâce aux autres duels`;
  }
}
</script>

<template>
  <section>
    <h2>Pourquoi cet ordre ?</h2>
    <ol>
      <li v-for="(step, i) in steps" :key="step.choice">
        <p class="choice" :class="{ first: step.rank === 1 }">
          <b>{{ step.rank }}</b>
          <span>{{ step.name }}<small v-if="i === 0 && reason">{{ reason }}</small></span>
        </p>
        <p v-if="step.gap" class="gap">
          <strong :class="step.gap.kind">{{ step.gap.votes }} à {{ step.gap.against }}</strong>
          <span>{{ explain(step.gap, steps[i + 1]!.name) }}</span>
        </p>
      </li>
    </ol>
    <p v-if="tally.circular" class="circle">
      Ici, des choix se battent en rond, comme à pierre-feuille-ciseaux. Dans ce cas, les victoires les plus larges
      pèsent plus lourd.
    </p>
  </section>
</template>

<style scoped lang="scss">
section { margin-bottom: 20px; }
ol { margin: 0; padding: 0; list-style: none; }

.choice {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0;
  padding: 13px 16px;
  border-radius: 14px;
  background: $paper;
  font-weight: 700;
  @include long-words;

  b { flex: none; width: 24px; font: 400 24px/1 $font-display; }
  span { min-width: 0; }
  small { display: block; font-size: 15px; font-weight: 500; }
}

.first { background: $tomato; color: $paper; font-size: 20px; }

.gap {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 0 27px;
  padding: 8px 0 8px 18px;
  border-left: 3px solid $ink;
  font-size: 15px;
  line-height: 1.3;

  strong { flex: none; padding: 2px 11px; border-radius: 99px; background: $blue; color: $paper; }
  .draw, .level { background: $ink; }
  .reversed { background: $tomato-dark; }
  span { min-width: 0; @include long-words; }
}

.circle { margin: 16px 0 0; }
</style>
