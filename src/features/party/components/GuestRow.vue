<script setup lang="ts">
import { computed, ref } from 'vue';
import AutoField from '@/shared/AutoField.vue';
import { useParty } from '../context';
import { money } from '../format';
import { dueBy, type Guest, type Pay, type Status, type WithId } from '../party';

const props = defineProps<{ guest: WithId<Guest>; names: string[] }>();

const { party, save } = useParty();
const open = ref(false);

const STATUSES: Record<Status, string> = { yes: 'Oui', maybe: 'Peut-être', no: 'Non' };
const PAYS: Record<Pay, string> = { share: 'La part normale', fixed: 'Un montant fixe', free: 'Rien, c\'est offert' };

// Ajustent les quantités des courses. « Normal » n'est pas enregistré.
const APPETITES = { small: 'Petit appétit', '': 'Normal', big: 'Gros mangeur' };
const THIRSTS = { none: 'Pas d\'alcool', small: 'Boit peu', '': 'Normal', big: 'Gros buveur' };

const due = computed(() => dueBy(party.value, props.guest));
const payLabel = computed(() => {
  if (props.guest.pay === 'free') return 'offert';
  if (props.guest.paid) return 'payé';
  return due.value === undefined ? '' : `doit ${money(due.value)}`;
});

const path = computed(() => `guests/${props.guest.id}`);
const set = (field: keyof Guest, value: unknown) => save({ [`${path.value}/${field}`]: value });

const duplicate = ref(false);
function rename(name: string | number | null) {
  duplicate.value = props.names.some(other => other.localeCompare(String(name), 'fr', { sensitivity: 'accent' }) === 0);
  if (!duplicate.value) set('name', name);
}

function remove() {
  if (confirm(`Retirer ${props.guest.name} de la liste ?`)) save({ [path.value]: null });
}
</script>

<template>
  <li class="guest" :class="guest.status">
    <div class="line">
      <button class="name" :aria-expanded="open" @click="open = !open">
        <span class="who">{{ guest.name }}</span>
        <span v-if="guest.status !== 'no' && payLabel" class="pay">{{ payLabel }}</span>
      </button>
      <fieldset>
        <legend class="sr-only">{{ guest.name }} vient ?</legend>
        <label v-for="(label, status) in STATUSES" :key="status" :class="{ on: guest.status === status }">
          <input type="radio" class="sr-only" :name="guest.id" :checked="guest.status === status" @change="set('status', status)" />
          {{ label }}
        </label>
      </fieldset>
    </div>

    <div v-if="open" class="more">
      <AutoField label="Nom" :value="guest.name" :maxlength="100" required @save="rename" />
      <p v-if="duplicate" class="error" role="alert">Ce nom est déjà pris.</p>
      <label class="field">
        Paie
        <select :value="guest.pay" @change="set('pay', ($event.target as HTMLSelectElement).value)">
          <option v-for="(label, pay) in PAYS" :key="pay" :value="pay">{{ label }}</option>
        </select>
      </label>
      <AutoField
        v-if="guest.pay === 'fixed'" label="Montant" type="number" suffix="€" :max="100000" :step="0.01"
        :value="guest.amount" @save="set('amount', $event)"
      />
      <AutoField label="Régime ou allergie" placeholder="Végé, sans gluten…" :maxlength="200" :value="guest.diet" @save="set('diet', $event)" />
      <div class="pair">
        <label class="field">
          Mange
          <select :value="guest.eats ?? ''" @change="set('eats', ($event.target as HTMLSelectElement).value || null)">
            <option v-for="(label, key) in APPETITES" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
        <label class="field">
          Boit
          <select :value="guest.drinks ?? ''" @change="set('drinks', ($event.target as HTMLSelectElement).value || null)">
            <option v-for="(label, key) in THIRSTS" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
      </div>
      <label v-if="guest.pay !== 'free'" class="check">
        <input type="checkbox" :checked="guest.paid" @change="set('paid', ($event.target as HTMLInputElement).checked || null)" />
        A payé
      </label>
      <button class="btn-link" @click="remove">Retirer de la liste</button>
    </div>
  </li>
</template>

<style scoped lang="scss">
.guest {
  border-radius: 14px;
  background: $paper;

  &.no .who { opacity: 0.6; text-decoration: line-through; }
}

.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 12px;
  padding: 6px 8px 6px 16px;
}

.name {
  flex: 1 1 150px;
  min-width: 0;
  min-height: 44px;
  padding: 6px 0;
  border: 0;
  background: none;
  text-align: left;
  @include long-words;
}

.who { margin-right: 10px; font-weight: 700; text-decoration: underline dotted rgba($ink, 0.5); text-underline-offset: 4px; }
.pay { font-size: 15px; }

fieldset { display: flex; margin: 0; padding: 0; border: 0; }

fieldset label {
  display: grid;
  place-items: center;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 99px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;

  &.on { background: $ink; color: $paper; }
  &:focus-within { outline: 3px solid $ink; outline-offset: 2px; }
}

.yes label.on { background: $blue; }
.no label.on { background: $tomato-dark; }

.more { padding: 10px 16px 16px; border-top: 2px solid rgba($ink, 0.12); }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; @include phone { grid-template-columns: 1fr; } }
.more .error { margin: -10px 0 16px; }
</style>
