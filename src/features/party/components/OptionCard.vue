<script setup lang="ts">
import { computed, ref } from 'vue';
import { type Fit, foodCost, foodFits } from '../budget';
import { useParty } from '../context';
import { money, moneyRange } from '../format';
import type { Option, WithId } from '../party';
import { recipePriced } from '../shopping';
import OptionForm from './OptionForm.vue';
import RecipeEditor from './RecipeEditor.vue';

const props = defineProps<{
  option: WithId<Option>;
  chosen: boolean;
  write: (option: Option) => Promise<boolean>;
}>();
defineEmits<{ choose: [chosen: boolean]; remove: [] }>();

const STAGES = { idea: 'Idée', quote: 'Devis reçu', confirmed: 'Confirmé' };
const FITS: Record<Fit, string> = {
  yes: 'Rentre dans le budget',
  depends: 'Rentre dans le budget, ou pas, selon qui vient',
  no: 'Dépasse le budget',
};

const { budget } = useParty();
const editing = ref(false);

const price = computed(() => {
  const { scenarios } = budget.value;
  if (recipePriced(props.option) && scenarios.length) return `${moneyRange(scenarios.map(s => foodCost(props.option, s.crowd)))} de courses`;
  return props.option.price === undefined ? 'Prix à trouver' : `${money(props.option.price)} ${props.option.per === 'guest' ? 'par personne' : 'au total'}`;
});
const fit = computed(() => (props.option.category === 'food' ? foodFits(props.option, budget.value) : undefined));
// Un lien saisi à la main n'est cliquable que s'il mène vers le web.
const link = computed(() => (/^https?:\/\//i.test(props.option.link ?? '') ? props.option.link : undefined));

async function submit(option: Option) {
  if (await props.write(option)) editing.value = false;
}
</script>

<template>
  <li class="card option" :class="{ chosen }">
    <OptionForm v-if="editing" :category="option.category" :option="option" @submit="submit" @cancel="editing = false" />
    <template v-else>
      <p v-if="chosen" class="stamp">Retenu</p>
      <h2>{{ option.name }}</h2>
      <p class="facts">{{ price }}, {{ STAGES[option.stage].toLowerCase() }}</p>
      <p v-if="fit" class="fit" :class="fit">{{ FITS[fit] }}</p>
      <p v-if="option.note" class="note">{{ option.note }}</p>
      <RecipeEditor v-if="option.category === 'food'" :option="option" />
      <p v-if="link"><a :href="link" target="_blank" rel="noopener noreferrer">Voir le site</a></p>
      <div class="buttons">
        <button v-if="option.category !== 'extra'" :class="chosen ? 'btn-link' : 'btn'" @click="$emit('choose', !chosen)">
          {{ chosen ? 'Ne plus retenir' : 'Retenir' }}
        </button>
        <button class="btn-link" @click="editing = true">Modifier</button>
        <button class="btn-link" @click="$emit('remove')">Supprimer</button>
      </div>
    </template>
  </li>
</template>

<style scoped lang="scss">
.option {
  position: relative;
  border: 4px solid transparent;

  &.chosen { border-color: $blue; }
  h2 { margin-bottom: 4px; }
}

// Coup de tampon sur la piste choisie
.stamp {
  float: right;
  margin: 0 0 6px 12px;
  padding: 4px 12px;
  border: 3px solid $blue;
  border-radius: 8px;
  color: $blue;
  font: 400 19px/1.2 $font-display;
  transform: rotate(6deg);
}

.facts { margin-bottom: 8px; font-weight: 600; }
.note { white-space: pre-line; @include long-words; }

.fit {
  margin-bottom: 10px;
  font-weight: 700;

  &.yes { color: $blue; }
  &.no { color: $tomato-dark; }
}

.buttons { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 20px; margin-top: 8px; }
</style>
