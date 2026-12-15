<script setup lang="ts">
import { computed, ref } from 'vue';
import AutoField from '@/shared/AutoField.vue';
import { collected } from '../budget';
import GuestRow from '../components/GuestRow.vue';
import { useParty } from '../context';
import { money, plural } from '../format';
import { type Guest, guestsOf } from '../party';
import { newKey } from '../party.service';

const { party, save } = useParty();

const guests = computed(() => guestsOf(party.value));
const count = (status: Guest['status']) => guestsOf(party.value, status).length;
const cash = computed(() => collected(party.value));
const diets = computed(() => guestsOf(party.value, 'yes', 'maybe').filter(guest => guest.diet));

const names = ref('');
const status = ref<Guest['status']>('maybe');
const skipped = ref('');

const same = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'accent' }) === 0;

async function add() {
  const fresh: string[] = [];
  const known: string[] = [];
  for (const name of names.value.split(/[\n,;]/).map(text => text.trim().slice(0, 100)).filter(Boolean)) {
    // Le prénom identifie l'invité au moment de voter : il doit être unique.
    const exists = [...guests.value.map(guest => guest.name), ...fresh].some(other => same(other, name));
    (exists ? known : fresh).push(name);
  }
  skipped.value = known.length ? `Déjà dans la liste : ${known.join(', ')}. Ajoute une initiale pour les distinguer.` : '';
  if (!fresh.length) return;
  const guest = (name: string): Guest => ({ name, status: status.value, pay: 'share' });
  if (await save(Object.fromEntries(fresh.map(name => [`guests/${newKey()}`, guest(name)])))) names.value = '';
}
</script>

<template>
  <h1>Invités</h1>
  <p class="lead">
    <template v-if="guests.length">
      {{ plural(count('yes'), 'présent') }}, {{ count('maybe') }} peut-être, {{ plural(count('no'), 'absent') }}.
      <template v-if="cash.expected">Reçu : {{ money(cash.received) }} sur {{ money(cash.expected) }}.</template>
    </template>
    <template v-else>Pas encore de liste ? Donne juste un nombre, ça suffit pour lancer le budget.</template>
  </p>

  <div class="card">
    <AutoField
      class="estimate"
      label="Vous serez environ"
      type="number"
      suffix="personnes"
      :max="1000"
      :step="1"
      :value="party.estimate"
      @save="save({ estimate: $event })"
    />
    <form @submit.prevent="add">
      <label class="field">
        Ajouter des invités
        <textarea v-model="names" rows="3" placeholder="Léa, Tom, Zoé…" />
      </label>
      <label class="field answer">
        Leur réponse
        <select v-model="status">
          <option value="maybe">Pas encore sûr</option>
          <option value="yes">Ils viennent</option>
        </select>
      </label>
      <p class="hint">Un nom par ligne ou séparés par des virgules. Ajoute-toi aussi, ainsi que la personne fêtée : vous mangez comme les autres.</p>
      <button class="btn" :disabled="!names.trim()">Ajouter</button>
      <p v-if="skipped" class="error" role="alert">{{ skipped }}</p>
    </form>
  </div>

  <ul v-if="guests.length" class="guests">
    <GuestRow v-for="guest in guests" :key="guest.id" :guest="guest" :names="guests.filter(g => g.id !== guest.id).map(g => g.name)" />
  </ul>

  <section v-if="diets.length" class="card diets">
    <h2>À savoir pour le repas</h2>
    <ul>
      <li v-for="guest in diets" :key="guest.id"><strong>{{ guest.name }}</strong> : {{ guest.diet }}</li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.estimate, .answer { max-width: 260px; }
.hint { font-size: 15px; }
.guests { display: grid; gap: 8px; margin: 20px 0 0; padding: 0; list-style: none; }
.diets { margin-top: 20px; background: $pink; ul { margin: 0; padding-left: 20px; } li { @include long-words; } }
</style>
