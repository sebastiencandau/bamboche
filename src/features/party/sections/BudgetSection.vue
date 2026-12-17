<script setup lang="ts">
import { computed } from 'vue';
import AutoField from '@/shared/AutoField.vue';
import { collected, type Scenario } from '../budget';
import { useParty } from '../context';
import { money, moneyRange } from '../format';
import { budgetHeadline } from '../headline';

const { party, budget, save } = useParty();

const headline = computed(() => budgetHeadline(budget.value));
const scenarios = computed(() => budget.value.scenarios);
const cash = computed(() => collected(party.value));

const titles = computed(() =>
  scenarios.value.length > 1
    ? ['Les présents', 'Tout le monde vient']
    : ['']);

const rows = computed(() => {
  const list = scenarios.value;
  const line = (label: string, read: (s: Scenario) => number | undefined, kind = '') => ({
    label, kind, cells: list.map(s => { const value = read(s); return value === undefined ? '–' : money(value); }),
  });
  return [
    { label: 'Personnes', kind: '', cells: list.map(s => String(s.heads)) },
    line('Parts normales', s => (party.value.share === undefined ? undefined : s.shares * party.value.share)),
    line('Montants fixes', s => s.fixed),
    line('Total des rentrées', s => s.income, 'total'),
    line('Lieu', s => s.place),
    line('Repas', s => s.food),
    ...(scenarios.value.some(s => s.shopping) ? [line('Boissons et reste', s => s.shopping)] : []),
    line('Extras', s => s.extras),
    line('Total des dépenses', s => s.spent, 'total'),
    line(budget.value.foodChosen ? 'Reste' : 'Reste pour le repas', s => s.left, 'result'),
  ];
});

const fairShares = computed(() => scenarios.value.flatMap(s => s.fairShare ?? []));
const showFair = computed(() => fairShares.value.length && scenarios.value.some(s => s.spent > 0));
</script>

<template>
  <h1>Budget</h1>
  <div class="card headline" :class="{ alert: headline.alert }">
    <strong v-if="headline.value">{{ headline.value }}</strong>
    <p>{{ headline.text }}</p>
  </div>

  <div class="card">
    <AutoField
      class="share" label="Part normale par personne" type="number" suffix="€" :max="100000" :step="0.01"
      :value="party.share" @save="save({ share: $event })"
    />
    <p>
      Quelqu'un met plus, ou ne paie rien ? Règle-le sur sa ligne dans
      <RouterLink :to="{ name: 'party-guests', params: { id: party.id } }">les invités</RouterLink>.
    </p>
    <p v-if="showFair">
      Pour couvrir tout juste les dépenses{{ budget.foodChosen ? '' : ' connues, sans le repas' }} :
      <strong>{{ moneyRange(fairShares) }} par part</strong>.
    </p>
  </div>

  <p v-if="budget.unpriced.length" class="card warning" role="status">
    Sans prix, donc pas encore compté : {{ budget.unpriced.join(', ') }}.
  </p>

  <div v-if="scenarios.length" class="card table">
    <table>
      <thead v-if="scenarios.length > 1">
        <tr><td /><th v-for="title in titles" :key="title" scope="col">{{ title }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.label" :class="row.kind">
          <th scope="row">{{ row.label }}</th>
          <td v-for="(cell, index) in row.cells" :key="index">{{ cell }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <p v-if="cash.expected" class="received">
    Déjà reçu : <strong>{{ money(cash.received) }}</strong> sur {{ money(cash.expected) }} attendus des invités
    qui ont dit oui.
  </p>
</template>

<style scoped lang="scss">
.card { margin-bottom: 16px; }
.share { max-width: 260px; }
.card > p:last-child { margin: 0; }

.headline {
  background: $ink;
  color: $paper;

  strong { display: block; margin-bottom: 4px; font: 400 clamp(32px, 8vw, 52px)/1.1 $font-display; color: $sun; }
  p { font-size: 19px; }
  &.alert { background: $tomato-dark; }
}

.warning { background: $pink; font-weight: 600; }

.table { padding: 8px 4px; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th, td { padding: 9px clamp(8px, 3vw, 20px); text-align: right; }
tbody th { font-weight: 500; text-align: left; }
thead th { font-size: 15px; line-height: 1.2; }
td { white-space: nowrap; }
.total > * { border-top: 2px solid rgba($ink, 0.15); border-bottom: 2px solid rgba($ink, 0.15); font-weight: 700; }
.result > * { padding-top: 14px; font-size: 19px; font-weight: 800; }
</style>
