<script setup lang="ts">
import { computed } from 'vue';
import type { Settings } from './purple';

const props = defineProps<{ settings: Settings }>();
const compares = computed(() => props.settings.mode === 'easy');
const ranges = computed(() => props.settings.mode !== 'hard');
</script>

<template>
  <ol>
    <li>À ton tour, <strong>annonce la suite</strong> : rouge, noir, ou purple (une rouge et une noire, dans n'importe quel ordre).</li>
    <li v-if="compares"><strong>Plus ou moins</strong> : par rapport à la dernière carte. L'as est la plus petite.</li>
    <li v-if="ranges"><strong>Inter ou exter</strong> : entre les deux dernières cartes, ou en dehors.</li>
    <li v-if="ranges">Une valeur égale, c'est perdu.</li>
    <li><strong>Juste</strong>, la carte rejoint le tas. <strong>Faux</strong>, tu prends une {{ settings.unit === 'sip' ? 'gorgée' : 'pénalité' }} par carte du tas, et tu recommences.</li>
    <li>Après <strong>{{ settings.goal }} cartes posées</strong> sans erreur, passe la main {{ settings.next === 'pick' ? 'à qui tu veux' : 'au suivant' }}, ou continue pour lui laisser un plus gros tas.</li>
  </ol>
</template>
