<script setup lang="ts">
import { useRouter } from 'vue-router';
import AutoField from '@/shared/AutoField.vue';
import { useAction } from '@/shared/useAction';
import { useParty } from '../context';
import { countdown, longDate } from '../format';
import { daysUntil } from '../party';
import { deleteParty } from '../party.service';

const { party, save } = useParty();
const router = useRouter();
const { busy, message, run } = useAction();

function destroy() {
  if (!confirm('Supprimer cette fête, ses invités et son budget ? Ses votes resteront dans « Mes votes ».')) return;
  run(async () => {
    const { id } = party.value;
    await router.replace({ name: 'my-parties' });
    await deleteParty(id);
  }, 'Suppression impossible. Réessaie.');
}
</script>

<template>
  <h1>Quand</h1>
  <p class="lead">{{ party.date ? `${longDate(party.date)}, ${countdown(daysUntil(party.date))}.` : 'Pas encore de date ? Reviens quand tu sauras.' }}</p>

  <div class="card">
    <AutoField label="Nom de la fête" :value="party.name" :maxlength="100" required @save="save({ name: $event })" />
    <div class="pair">
      <AutoField label="Date" type="date" :value="party.date" @save="save({ date: $event })" />
      <AutoField label="Heure" type="time" :value="party.time" @save="save({ time: $event })" />
    </div>
  </div>

  <button class="btn-link delete" :disabled="busy" @click="destroy">Supprimer la fête</button>
  <p v-if="message" class="error" role="alert">{{ message }}</p>
</template>

<style scoped lang="scss">
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; @include phone { grid-template-columns: 1fr; } }
.delete { margin-top: 28px; }
</style>
