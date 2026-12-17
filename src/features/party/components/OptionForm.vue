<script setup lang="ts">
import { reactive } from 'vue';
import type { Category, Option } from '../party';

const props = defineProps<{ category: Category; option?: Option; placeholder?: string; per?: Option['per'] }>();
const emit = defineEmits<{ submit: [option: Option]; cancel: [] }>();

const form = reactive({
  name: props.option?.name ?? '',
  price: props.option?.price ?? ('' as number | ''),
  per: props.option?.per ?? props.per ?? 'total',
  stage: props.option?.stage ?? 'idea',
  link: props.option?.link ?? '',
  note: props.option?.note ?? '',
});

function submit() {
  const option: Option = { category: props.category, name: form.name.trim(), per: form.per, stage: form.stage };
  // Firebase refuse `undefined` : on n'envoie que ce qui est rempli.
  if (form.price !== '') option.price = form.price;
  if (form.link.trim()) option.link = form.link.trim();
  if (form.note.trim()) option.note = form.note.trim();
  // La recette s'édite ailleurs : sans ça, enregistrer le formulaire l'effacerait.
  if (props.option?.serves) option.serves = props.option.serves;
  if (props.option?.ingredients) option.ingredients = props.option.ingredients;
  emit('submit', option);
}
</script>

<template>
  <form @submit.prevent="submit">
    <label class="field">
      Nom
      <input v-model="form.name" maxlength="200" :placeholder="placeholder" required pattern=".*\S.*" />
    </label>
    <div class="grid">
      <label class="field">
        Prix en € (facultatif)
        <input v-model="form.price" type="number" inputmode="decimal" min="0" max="1000000" step="0.01" />
      </label>
      <label class="field">
        Ce prix est
        <select v-model="form.per">
          <option value="total">au total</option>
          <option value="guest">par personne</option>
        </select>
      </label>
      <label class="field">
        Étape
        <select v-model="form.stage">
          <option value="idea">Idée</option>
          <option value="quote">Devis reçu</option>
          <option value="confirmed">Confirmé</option>
        </select>
      </label>
    </div>
    <label class="field">
      Lien (facultatif)
      <input v-model="form.link" type="url" maxlength="500" placeholder="https://" pattern="https?://.*" />
    </label>
    <label class="field">
      Note (facultatif)
      <textarea v-model="form.note" rows="2" maxlength="1000" placeholder="Contact, caution, date limite du devis…" />
    </label>
    <div class="buttons">
      <button class="btn">Enregistrer</button>
      <button type="button" class="btn-link" @click="$emit('cancel')">Annuler</button>
    </div>
  </form>
</template>

<style scoped lang="scss">
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  align-items: end;
  gap: 0 16px;

  @include phone { grid-template-columns: 1fr; }
}

.buttons { display: flex; align-items: center; gap: 20px; }
</style>
