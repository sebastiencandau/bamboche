<script setup lang="ts">
import { watch } from 'vue';
import { useTapGuard } from '@/shared/useTapGuard';
import type { GameRules } from '../common';
import { useHost } from '../useHost';

/** Monté sur le téléphone de l'hôte pendant toute la partie : c'est lui qui la fait tourner. */
const props = defineProps<{
  id: string;
  rules: GameRules<any, any>;
  step: number;
  over: boolean;
  main?: string; // quand c'est à l'hôte de faire avancer
  skip?: string; // de quoi débloquer la partie quand quelqu'un ne répond plus
  canEnd?: boolean;
}>();

const { message, force, reset, end, destroy } = useHost(props.id, props.rules);
const { tap, reset: guard } = useTapGuard();
watch(() => props.step, guard);

const stop = () => { if (confirm('Terminer la partie maintenant ?')) end(); };
</script>

<template>
  <div class="host">
    <button v-if="over" class="btn" @click="tap(reset)">Rejouer</button>
    <button v-else-if="main" class="btn" @click="tap(force)">{{ main }}</button>
    <div class="links">
      <button v-if="skip && !main && !over" class="btn-link" @click="tap(force)">{{ skip }}</button>
      <button v-if="canEnd" class="btn-link" @click="tap(stop)">Terminer</button>
      <RouterLink v-if="over" class="btn-link" :to="{ name: 'my-tables' }">Fermer la table</RouterLink>
      <button v-else class="btn-link" @click="tap(destroy)">Supprimer la partie</button>
    </div>
    <p v-if="message" role="alert">{{ message }}</p>
  </div>
</template>

<style scoped lang="scss">
.host {
  display: grid;
  justify-items: center;

  .btn { width: 100%; }
  p { margin: 8px 0 0; font-weight: 700; }
}

.links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 22px;

  .btn-link { font-size: 15px; }
}
</style>
