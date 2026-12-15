<script setup lang="ts">
/** Lieu, repas ou extras : mêmes pistes, mêmes étapes. Seuls les extras s'additionnent tous. */
import { computed, ref } from 'vue';
import OptionCard from '../components/OptionCard.vue';
import OptionForm from '../components/OptionForm.vue';
import PollBanner from '../components/PollBanner.vue';
import { useParty } from '../context';
import { budgetHeadline } from '../headline';
import { type Category, type Option, optionsOf, type WithId } from '../party';
import { newKey } from '../party.service';

const props = defineProps<{ category: Category }>();

const TEXTS = {
  place: { title: 'Lieu', lead: 'Note toutes tes pistes, puis retiens la bonne.', add: 'Ajouter un lieu', placeholder: 'Gîte des Tilleuls', per: 'total' },
  food: { title: 'Repas', lead: 'Balance tes idées, même sans prix. Les invités peuvent trancher par un vote.', add: 'Ajouter une idée', placeholder: 'Raclette géante', per: 'guest' },
  extra: { title: 'Extras', lead: 'Boissons, sono, déco, ménage… Tout ce qui est ici compte dans le budget.', add: 'Ajouter une dépense', placeholder: 'Boissons', per: 'total' },
} as const;

const { party, budget, save } = useParty();

const text = computed(() => TEXTS[props.category]);
const options = computed(() => optionsOf(party.value, props.category));
const votable = computed(() => (props.category === 'extra' ? undefined : props.category));
const chosenId = computed(() => votable.value && party.value.chosen?.[votable.value]);
const headline = computed(() => budgetHeadline(budget.value));

const adding = ref(false);

/** Une piste confirmée est forcément celle qu'on retient. Un premier devis aussi, faute de concurrent. */
const retained = (id: string, option: Option) =>
  votable.value && (option.stage === 'confirmed' || (option.stage === 'quote' && !chosenId.value && options.value.every(o => o.id === id)))
    ? { [`chosen/${votable.value}`]: id }
    : {};

async function write(id: string, option: Option) {
  return save({ [`options/${id}`]: option, ...retained(id, option) });
}

async function add(option: Option) {
  if (await write(newKey(), option)) adding.value = false;
}

const choose = (id: string | null) => save({ [`chosen/${votable.value}`]: id });

function remove(option: WithId<Option>) {
  if (!confirm(`Supprimer « ${option.name} » ?`)) return;
  save({ [`options/${option.id}`]: null, ...(chosenId.value === option.id && { [`chosen/${votable.value}`]: null }) });
}

const chooseWinner = (name: string) => {
  const winner = options.value.find(option => option.name === name);
  if (winner) choose(winner.id);
};
</script>

<template>
  <h1>{{ text.title }}</h1>
  <p class="lead">{{ text.lead }}</p>

  <p v-if="category === 'food' && !budget.foodChosen && headline.value" class="card left" :class="{ alert: headline.alert }">
    <strong>{{ headline.value }}</strong> {{ headline.text }}
  </p>

  <PollBanner v-if="votable" :category="votable" :options="options" :chosen="!!chosenId" @choose="chooseWinner" />

  <ul v-if="options.length" class="options">
    <OptionCard
      v-for="option in options"
      :key="option.id"
      :option="option"
      :chosen="option.id === chosenId"
      :write="value => write(option.id, value)"
      @choose="choose($event ? option.id : null)"
      @remove="remove(option)"
    />
  </ul>

  <div v-if="adding || !options.length" class="card">
    <h2>{{ text.add }}</h2>
    <OptionForm :category="category" :placeholder="text.placeholder" :per="text.per" @submit="add" @cancel="adding = false" />
  </div>
  <button v-else class="btn" @click="adding = true">{{ text.add }}</button>
</template>

<style scoped lang="scss">
.options { display: grid; gap: 12px; margin: 0 0 20px; padding: 0; list-style: none; }

.left {
  margin-bottom: 20px;
  background: $pink;

  strong { display: block; font: 400 32px/1.15 $font-display; }
  &.alert { background: $tomato-dark; color: $paper; }
}
</style>
