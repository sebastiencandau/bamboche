<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAction } from '@/shared/useAction';
import { deleteTable, type Table, updateSettings } from '../game.service';
import { MAX_PLAYERS, MIN_PLAYERS, type Player, type Settings } from '../pyramid/pyramid';
import { useHost } from '../useHost';

const props = defineProps<{ table: Table; players: Player[] }>();

const router = useRouter();
const { message: failure, start } = useHost(props.table.id);
const { busy, message, run } = useAction();

const CHOICES = [
  { key: 'mode', title: 'Mode', options: [{ value: 'slow', label: 'Classique' }, { value: 'fast', label: 'Rapide' }] },
  { key: 'rows', title: 'Pyramide', options: [{ value: 3, label: '6 cartes' }, { value: 5, label: '15 cartes' }] },
  { key: 'unit', title: 'On joue', options: [{ value: 'sip', label: 'des gorgées' }, { value: 'point', label: 'des points' }] },
] as const;

const hint = computed(() => props.table.settings.mode === 'slow'
  ? 'Une pénalité à la fois, sous les yeux de tous. Idéal jusqu\'à 8.'
  : 'Chacun répond d\'un coup à tous ceux qui le visent. Idéal pour les grands groupes.');
const ready = computed(() => props.players.length >= MIN_PLAYERS && props.players.length <= MAX_PLAYERS);

const change = (settings: Partial<Settings>) => run(() => updateSettings(props.table.id, settings), 'Réglage non enregistré. Réessaie.');

function destroy() {
  if (!confirm('Supprimer cette table ?')) return;
  run(async () => {
    await router.replace({ name: 'my-tables' });
    await deleteTable(props.table.id);
  }, 'Suppression impossible. Réessaie.');
}
</script>

<template>
  <section class="card host">
    <fieldset v-for="choice in CHOICES" :key="choice.key">
      <legend>{{ choice.title }}</legend>
      <label v-for="option in choice.options" :key="option.value" :class="{ on: table.settings[choice.key] === option.value }">
        <input
          type="radio" class="sr-only" :name="choice.key" :checked="table.settings[choice.key] === option.value"
          @change="change({ [choice.key]: option.value })"
        />
        {{ option.label }}
      </label>
    </fieldset>
    <p>{{ hint }}</p>
    <button class="btn" :disabled="busy || !ready" @click="start(table.settings, players)">Distribuer les cartes</button>
    <p v-if="players.length < MIN_PLAYERS" class="info">Il faut être au moins {{ MIN_PLAYERS }}. Ajoute ton prénom, et fais scanner le QR code.</p>
    <p v-else class="info">Garde cette page ouverte pendant la partie : c'est ton téléphone qui distribue.</p>
    <p v-if="failure || message" class="error" role="alert">{{ failure || message }}</p>
    <button class="btn-link" :disabled="busy" @click="destroy">Supprimer la table</button>
  </section>
</template>

<style scoped lang="scss">
.host { margin-bottom: 20px; }

fieldset {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 0 0 16px;
  padding: 0;
  border: 0;
}

legend { padding: 0 0 6px; font-weight: 700; }

label {
  display: grid;
  place-items: center;
  min-height: 48px;
  padding: 6px 10px;
  border: 2px solid rgba($ink, 0.55);
  border-radius: 14px;
  font-weight: 700;
  text-align: center;
  cursor: pointer;

  &.on { border-color: $ink; background: $ink; color: $paper; }
  &:focus-within { outline: 3px solid $ink; outline-offset: 3px; }
}
</style>
