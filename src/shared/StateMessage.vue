<script setup lang="ts">
import BuntingBar from './BuntingBar.vue';

defineProps<{ title: string }>();
</script>

<template>
  <section>
    <BuntingBar :total="9" :lit="9" />
    <h1>{{ title }}</h1>
    <p class="lead"><slot /></p>
  </section>
</template>
