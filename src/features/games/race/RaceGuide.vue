<script setup lang="ts">
import { computed } from 'vue';
import { capOf, type Settings } from './race';

const props = defineProps<{ settings: Settings }>();
const unit = computed(() => (props.settings.unit === 'sip' ? 'gorgées' : 'points'));
</script>

<template>
  <ol>
    <li><strong>Choisis un cheval</strong> et mise de 1 à {{ settings.max }} {{ unit }}. On peut être plusieurs dessus.</li>
    <li><strong>Trois sprints</strong> par course : tape l'écran le plus vite possible pendant 5 secondes, à deux pouces si tu veux.</li>
    <li>À plusieurs sur un cheval, c'est la <strong>moyenne</strong> de l'écurie qui compte. Mieux que les autres chevaux, tu avances. Moins bien, tu recules.</li>
    <li><strong>1er</strong>, tu donnes le double de ta mise. <strong>2e</strong>, tu donnes ta mise. <strong>3e</strong>, rien.</li>
    <li><strong>4e</strong>, tu prends ta mise. <strong>5e</strong>, tu prends le double.</li>
    <li>Interdit de donner à son écurie. Personne ne prend plus de {{ capOf(settings) }} {{ unit }} par course.</li>
  </ol>
</template>
