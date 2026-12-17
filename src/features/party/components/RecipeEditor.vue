<script setup lang="ts">
/** La recette d'un repas. Les courses en tirent les quantités pour tout le monde. */
import { computed, reactive } from 'vue';
import AutoField from '@/shared/AutoField.vue';
import { useParty } from '../context';
import { plural } from '../format';
import type { Ingredient, Option, Unit, WithId } from '../party';
import { newKey } from '../party.service';
import { ingredientsOf, SERVES, UNITS } from '../shopping';

const props = defineProps<{ option: WithId<Option> }>();

const { save } = useParty();
const path = computed(() => `options/${props.option.id}`);
const ingredients = computed(() => ingredientsOf(props.option));

const blank = () => ({ name: '', qty: '' as number | '', unit: 'g' as Unit });
const draft = reactive(blank());

async function add() {
  const ingredient: Ingredient = { name: draft.name.trim(), qty: Number(draft.qty), unit: draft.unit };
  if (await save({ [`${path.value}/ingredients/${newKey()}`]: ingredient })) Object.assign(draft, blank());
}
const set = (id: string, field: keyof Ingredient, value: unknown) => save({ [`${path.value}/ingredients/${id}/${field}`]: value });
const remove = (id: string) => save({ [`${path.value}/ingredients/${id}`]: null });

/** Changer d'unité fausserait le prix déjà saisi s'il ne s'achète plus pareil. */
const setUnit = (ingredient: WithId<Ingredient>, unit: Unit) => save({
  [`${path.value}/ingredients/${ingredient.id}/unit`]: unit,
  ...(UNITS[unit].buy !== UNITS[ingredient.unit].buy && { [`${path.value}/ingredients/${ingredient.id}/price`]: null }),
});
</script>

<template>
  <details class="recipe">
    <summary>{{ ingredients.length ? `Recette, ${plural(ingredients.length, 'ingrédient')}` : 'Ajouter la recette' }}</summary>
    <AutoField class="serves" label="Pour combien de personnes ?" type="number" :max="1000" :step="1" :value="option.serves ?? SERVES" @save="save({ [`${path}/serves`]: $event || null })" />

    <ul v-if="ingredients.length">
      <li v-for="ingredient in ingredients" :key="ingredient.id" class="row">
        <span class="name">{{ ingredient.name }}</span>
        <input
          type="number" inputmode="decimal" min="0.01" max="100000" step="0.01" :value="ingredient.qty" :aria-label="`Quantité de ${ingredient.name}`"
          @change="Number(($event.target as HTMLInputElement).value) > 0 && set(ingredient.id, 'qty', Number(($event.target as HTMLInputElement).value))"
        />
        <select :value="ingredient.unit" :aria-label="`Unité de ${ingredient.name}`" @change="setUnit(ingredient, ($event.target as HTMLSelectElement).value as Unit)">
          <option v-for="(unit, key) in UNITS" :key="key" :value="key">{{ unit.label }}</option>
        </select>
        <button :aria-label="`Retirer ${ingredient.name}`" @click="remove(ingredient.id)">✕</button>
      </li>
    </ul>

    <form class="row" @submit.prevent="add">
      <input v-model="draft.name" class="name" maxlength="100" placeholder="Fromage à raclette" aria-label="Nouvel ingrédient" required pattern=".*\S.*" />
      <input v-model="draft.qty" type="number" inputmode="decimal" min="0.01" max="100000" step="0.01" placeholder="Qté" aria-label="Quantité" required />
      <select v-model="draft.unit" aria-label="Unité">
        <option v-for="(unit, key) in UNITS" :key="key" :value="key">{{ unit.label }}</option>
      </select>
      <button class="add" aria-label="Ajouter l'ingrédient">+</button>
    </form>
  </details>
</template>

<style scoped lang="scss">
.recipe { margin: 4px 0 8px; }
summary { min-height: 44px; padding: 10px 0; font-weight: 700; cursor: pointer; }
.serves { max-width: 240px; }
ul { margin: 0; padding: 0; list-style: none; }

.row {
  display: grid;
  grid-template-columns: 1fr 88px 96px 44px;
  align-items: center;
  gap: 6px 8px;
  padding: 6px 0;

  @include phone {
    grid-template-columns: 1fr 1fr 44px;
    .name { grid-column: 1 / -1; }
  }

  input, select {
    width: 100%;
    min-width: 0;
    min-height: 46px;
    padding: 8px 10px;
    border: 2px solid rgba($ink, 0.5);
    border-radius: 10px;
    background: $paper;
    font-size: 16px;
  }

  button { width: 44px; height: 44px; border: 0; border-radius: 99px; background: none; font-size: 18px; font-weight: 700; cursor: pointer; }
  .add { background: $ink; color: $paper; font-size: 24px; }
}

li.row { border-bottom: 2px solid rgba($ink, 0.1); }
li .name { font-weight: 600; @include long-words; }
form.row { margin-top: 8px; }
</style>
