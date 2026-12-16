<script setup lang="ts">
import type { Settings } from './pyramid';

defineProps<{ settings: Settings }>();
</script>

<template>
  <ol>
    <li><strong>Retiens tes 4 cartes</strong>, dans l'ordre. Elles se cachent au bout de 10 secondes.</li>
    <li>Une carte de la pyramide se retourne. <strong>Tu as 20 secondes</strong> pour dire que tu as la même et viser quelqu'un, ou passer. Tu as le droit de mentir.</li>
    <li><strong>Bim !</strong> La personne visée accepte, ou crie menteur. Aucun chrono : on débat.</li>
    <li>Si on t'accuse, montre la bonne carte de mémoire. <strong>Celui qui a tort prend le double.</strong></li>
    <li>Plus on monte, plus ça vaut cher. À la fin, chacun récite sa main : {{ settings.unit === 'sip' ? '2 gorgées' : '2 points' }} par erreur.</li>
  </ol>
</template>
