<script setup lang="ts">
import { computed, reactive } from 'vue';
import AutoField from '@/shared/AutoField.vue';
import ShoppingLine from '../components/ShoppingLine.vue';
import { costOf } from '../budget';
import { useParty } from '../context';
import { money, plural } from '../format';
import { chosenOf, optionsOf, type ShoppingItem } from '../party';
import { newKey } from '../party.service';
import { crowdsOf, type DrinkKind, drinksOf, glassesOf, HOURS, KINDS, listOf, othersOf, PACKS, recipePriced, totalOf } from '../shopping';

const { party, save } = useParty();

// ── Pour qui ─────────────────────────────────────────────────────────────────

const crowds = computed(() => crowdsOf(party.value));
const split = computed(() => crowds.value.sure.heads > 0 && crowds.value.sure.heads < crowds.value.all.heads);
const count = computed(() => (split.value ? party.value.shopping?.count ?? 'all' : 'all'));
const crowd = computed(() => crowds.value[count.value]);
const choices = computed(() => ({
  sure: `Confirmés (${crowds.value.sure.heads})`,
  all: `Avec les peut-être (${crowds.value.all.heads})`,
}));

const list = computed(() => listOf(party.value, crowd.value));
const lines = computed(() => Object.values(list.value).flat());
const total = computed(() => totalOf(lines.value));
const missing = computed(() => lines.value.filter(line => line.price === undefined).length);

// ── Nourriture ───────────────────────────────────────────────────────────────

const meal = computed(() => chosenOf(party.value, 'food'));
const foodMissing = computed(() => list.value.food.filter(line => line.price === undefined).length);
/** Ce que le budget retient pour le repas : l'estimation, puis les courses dès qu'elles sont complètes. */
const foodNote = computed(() => {
  if (!meal.value || !list.value.food.length) return '';
  const estimate = meal.value.price === undefined ? undefined : money(costOf(meal.value, crowd.value.heads));
  const food = money(totalOf(list.value.food));
  if (recipePriced(meal.value)) return estimate ? `${food} de courses, au lieu des ${estimate} estimés. C'est ce total qui compte dans le budget.` : `${food} de courses, comptés dans le budget.`;
  const left = `Encore ${plural(foodMissing.value, 'prix', 'prix')} à trouver.`;
  return estimate ? `${left} D'ici là, le budget garde ton estimation de ${estimate}.` : `${left} D'ici là, le repas n'est pas compté dans le budget.`;
});

// ── Boissons et reste ────────────────────────────────────────────────────────

const drinks = computed(() => Object.fromEntries(drinksOf(party.value).map(drink => [drink.id, drink])));
const others = computed(() => Object.fromEntries(othersOf(party.value).map(other => [other.id, other])));
const glasses = computed(() => glassesOf(party.value));
/** Les boissons étaient à mettre dans les extras avant l'arrivée des courses. */
const twice = computed(() => (Object.keys(drinks.value).length
  ? optionsOf(party.value, 'extra').find(extra => /boisson|bière|alcool|\bvins?\b|\bsofts?\b/i.test(extra.name)) : undefined));

const set = (id: string, field: keyof ShoppingItem, value: unknown) => save({ [`shopping/items/${id}/${field}`]: value });
const remove = (id: string) => save({ [`shopping/items/${id}`]: null });

const drink = reactive({ name: '', kind: 'light' as DrinkKind, pack: 'can' });
const pickKind = () => { drink.pack = Object.keys(PACKS[drink.kind])[0]!; };
async function addDrink() {
  const item: ShoppingItem = { section: 'drink', name: drink.name.trim(), kind: drink.kind, pack: drink.pack };
  if (await save({ [`shopping/items/${newKey()}`]: item })) drink.name = '';
}

const other = reactive({ name: '', qty: 1 as number | '', per: 'total' as 'total' | 'guest' });
async function addOther() {
  const item: ShoppingItem = { section: 'other', name: other.name.trim(), qty: Number(other.qty), per: other.per };
  if (await save({ [`shopping/items/${newKey()}`]: item })) Object.assign(other, { name: '', qty: 1 });
}

const to = (section: string) => ({ name: `party-${section}`, params: { id: party.value.id } });
</script>

<template>
  <h1>Courses</h1>

  <p v-if="!crowds.all.heads" class="card notice">
    Pour calculer les quantités, il me faut du monde :
    <RouterLink :to="to('guests')">dis combien vous serez</RouterLink>, même à peu près.
  </p>

  <div class="card total">
    <strong>{{ money(total) }}</strong>
    <p>
      {{ lines.length ? `pour ${plural(crowd.heads, 'personne')}` : 'La liste est vide pour le moment.' }}{{ missing ? `, sans compter ${plural(missing, 'prix', 'prix')} à trouver` : '' }}
    </p>
    <fieldset v-if="split">
      <legend class="sr-only">Compter qui ?</legend>
      <label v-for="(label, key) in choices" :key="key" :class="{ on: count === key }">
        <input type="radio" class="sr-only" name="count" :checked="count === key" @change="save({ 'shopping/count': key })" />
        {{ label }}
      </label>
    </fieldset>
  </div>

  <section class="card">
    <h2>Nourriture</h2>
    <p v-if="!meal">Retiens d'abord <RouterLink :to="to('food')">un repas</RouterLink>, et sa recette arrivera ici.</p>
    <p v-else-if="!list.food.length"><RouterLink :to="to('food')">Écris la recette</RouterLink> de « {{ meal.name }} », je m'occupe des quantités.</p>
    <template v-else>
      <p>D'après la recette de « {{ meal.name }} ». <RouterLink :to="to('food')">La modifier</RouterLink></p>
      <ul>
        <ShoppingLine v-for="line in list.food" :key="line.id" :line="line" @price="save({ [`options/${meal.id}/ingredients/${line.id}/price`]: $event })" />
      </ul>
      <p class="note">{{ foodNote }}</p>
    </template>
  </section>

  <section class="card">
    <h2>Boissons</h2>
    <p>Une estimation : un verre d'alcool et un verre de soft par heure et par personne. Corrige selon ta bande.</p>
    <p v-if="twice" class="notice">
      « {{ twice.name }} » est aussi dans <RouterLink :to="to('extras')">tes extras</RouterLink>. Supprime-le là-bas, sinon ça compte deux fois.
    </p>
    <AutoField class="hours" label="Durée de la fête" type="number" suffix="heures" :max="72" :step="0.5" :value="party.shopping?.hours ?? HOURS" @save="save({ 'shopping/hours': $event || null })" />
    <ul v-if="list.drinks.length">
      <ShoppingLine v-for="line in list.drinks" :key="line.id" :line="line" removable @price="set(line.id, 'price', $event)" @remove="remove(line.id)">
        <AutoField label="Verres par personne" type="number" :max="100" :step="0.1" :value="glasses[line.id]" @save="set(line.id, 'glasses', $event)" />
      </ShoppingLine>
    </ul>
    <form @submit.prevent="addDrink">
      <label class="field">Ajouter une boisson<input v-model="drink.name" maxlength="100" placeholder="Bière blonde" required pattern=".*\S.*" /></label>
      <div class="pair">
        <label class="field">
          Type
          <select v-model="drink.kind" @change="pickKind"><option v-for="(label, key) in KINDS" :key="key" :value="key">{{ label }}</option></select>
        </label>
        <label class="field">
          En
          <select v-model="drink.pack"><option v-for="(pack, key) in PACKS[drink.kind]" :key="key" :value="key">{{ pack.label }}</option></select>
        </label>
      </div>
      <button class="btn">Ajouter</button>
    </form>
  </section>

  <section class="card">
    <h2>Le reste</h2>
    <p>Gobelets, glaçons, charbon, sacs poubelle…</p>
    <ul v-if="list.others.length">
      <ShoppingLine v-for="line in list.others" :key="line.id" :line="line" removable @price="set(line.id, 'price', $event)" @remove="remove(line.id)">
        <AutoField :label="others[line.id]!.per === 'guest' ? 'Par personne' : 'Quantité'" type="number" :max="100000" :step="0.1" :value="others[line.id]!.qty" @save="set(line.id, 'qty', $event || null)" />
      </ShoppingLine>
    </ul>
    <form @submit.prevent="addOther">
      <label class="field">Ajouter un article<input v-model="other.name" maxlength="100" placeholder="Sac de glaçons" required pattern=".*\S.*" /></label>
      <div class="pair">
        <label class="field">Quantité<input v-model="other.qty" type="number" inputmode="decimal" min="0.1" max="100000" step="0.1" required /></label>
        <label class="field">
          Compté
          <select v-model="other.per"><option value="total">au total</option><option value="guest">par personne</option></select>
        </label>
      </div>
      <button class="btn">Ajouter</button>
    </form>
  </section>

  <p>
    Un gros mangeur, quelqu'un qui ne boit pas ? Règle-le sur sa ligne dans
    <RouterLink :to="to('guests')">les invités</RouterLink>, les quantités suivront.
  </p>
</template>

<style scoped lang="scss">
.card { margin-bottom: 16px; }
ul { margin: 0 0 18px; padding: 0; list-style: none; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; @include phone { grid-template-columns: 1fr; } }
.hours { max-width: 200px; }
.note { margin: 0; font-weight: 700; }
.notice { font-weight: 600; }
p.notice:not(.card) { padding: 10px 14px; border-radius: 12px; background: $pink; }
.card.notice { background: $pink; }

.total {
  background: $ink;
  color: $paper;

  strong { display: block; color: $sun; font: 400 clamp(38px, 10vw, 56px)/1.1 $font-display; }
  p { margin: 4px 0 0; font-size: 18px; }
}

fieldset { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; padding: 0; border: 0; }

fieldset label {
  display: grid;
  place-items: center;
  min-height: 44px;
  padding: 0 16px;
  border: 2px solid $paper;
  border-radius: 99px;
  font-weight: 600;
  cursor: pointer;

  &.on { background: $sun; border-color: $sun; color: $ink; }
  &:focus-within { outline: 3px solid $sun; outline-offset: 2px; }
}
</style>
