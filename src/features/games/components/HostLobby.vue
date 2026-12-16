<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAction } from '@/shared/useAction';
import { GAMES } from '../catalog';
import type { Player } from '../common';
import { deleteTable, type Settings, type Table, updateSettings } from '../game.service';
import { useHost } from '../useHost';

const props = defineProps<{ table: Table; players: Player[] }>();

const router = useRouter();
const game = GAMES[props.table.kind];
const { message: failure, start } = useHost(props.table.id, game.rules);
const { busy, message, run } = useAction();

const ready = computed(() => props.players.length >= game.players.min && props.players.length <= game.players.max);

const change = (settings: Settings) =>
  run(() => updateSettings(props.table.id, { ...props.table.settings, ...settings }), 'Réglage non enregistré. Réessaie.');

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
    <fieldset v-for="choice in game.choices" :key="choice.key" :class="{ short: choice.options.length > 3 }">
      <legend>{{ choice.title }}</legend>
      <label v-for="option in choice.options" :key="option.value" :class="{ on: table.settings[choice.key] === option.value }">
        <input
          type="radio" class="sr-only" :name="choice.key" :checked="table.settings[choice.key] === option.value"
          @change="change({ [choice.key]: option.value })"
        />
        {{ option.label }}
      </label>
    </fieldset>
    <p>{{ game.hint(table.settings) }}</p>
    <button class="btn" :disabled="busy || !ready" @click="start(table.settings, players)">Distribuer les cartes</button>
    <p v-if="players.length < game.players.min" class="info">Il faut être au moins {{ game.players.min }}. Ajoute ton prénom, et fais scanner le QR code.</p>
    <p v-else class="info">Garde cette page ouverte pendant la partie : c'est ton téléphone qui distribue.</p>
    <p v-if="failure || message" class="error" role="alert">{{ failure || message }}</p>
    <button class="btn-link" :disabled="busy" @click="destroy">Supprimer la table</button>
  </section>
</template>

<style scoped lang="scss">
.host { margin-bottom: 20px; }

fieldset {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(84px, 1fr));
  gap: 8px;

  &.short { grid-template-columns: repeat(auto-fit, minmax(44px, 1fr)); }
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
