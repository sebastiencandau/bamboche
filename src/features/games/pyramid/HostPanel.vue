<script setup lang="ts">
import { computed, watch } from 'vue';
import { useTapGuard } from '@/shared/useTapGuard';
import { useHost } from '../useHost';
import type { View } from './pyramid';
import { listOf, nameIn } from './wording';

/** Monté sur le téléphone de l'hôte pendant toute la partie : c'est lui qui la fait tourner. */
const props = defineProps<{ id: string; view: View; me: string }>();

const { message, force, reset } = useHost(props.id);
const { tap, reset: guard } = useTapGuard();
watch(() => props.view.step, guard);

const name = computed(() => nameIn(props.view));
const isLast = computed(() => props.view.position + 1 >= props.view.rows.flat().length);

/** De quoi débloquer la partie quand quelqu'un ne répond plus. */
const skip = computed(() => {
  const { phase, target, accused, shown } = props.view;
  if (phase === 'memorize' || phase === 'choose' || phase === 'recite') return 'Ne plus attendre';
  if (phase === 'answer' && target !== props.me) return `Passer : ${name.value(target)} accepte`;
  if (phase === 'show') return `Passer : ${listOf(accused.filter(id => !shown.includes(id)).map(name.value))} ne montre rien`;
  if (phase === 'verdict' && target !== props.me) return 'Continuer à sa place';
  return undefined;
});
</script>

<template>
  <div class="host">
    <button v-if="view.phase === 'recap'" class="btn" @click="tap(force)">{{ isLast ? 'Dernière épreuve' : 'Carte suivante' }}</button>
    <button v-else-if="view.phase === 'final'" class="btn" @click="tap(reset)">Rejouer</button>
    <button v-else-if="skip" class="btn-link" @click="tap(force)">{{ skip }}</button>
    <p v-if="message" role="alert">{{ message }}</p>
  </div>
</template>

<style scoped lang="scss">
.host {
  display: grid;
  justify-items: center;

  .btn { width: 100%; }
  .btn-link { font-size: 15px; }
  p { margin: 8px 0 0; font-weight: 700; }
}
</style>
