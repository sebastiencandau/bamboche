<script setup lang="ts">
import StateMessage from '@/shared/StateMessage.vue';
import type { Poll } from '../poll.service';

defineProps<{ poll: Poll; remaining: { name: string; index: number }[]; notice: string }>();
defineEmits<{ pick: [index: number] }>();
</script>

<template>
  <StateMessage v-if="!remaining.length" :title="poll.question">
    Tout le monde a voté. Le résultat s'affichera ici à la clôture.
  </StateMessage>

  <section v-else>
    <h1>{{ poll.question }}</h1>
    <p class="lead">Qui es-tu ? Prends ton badge pour voter.</p>
    <p v-if="notice" class="error notice" role="alert">{{ notice }}</p>
    <TransitionGroup name="badge" tag="ul" class="badges">
      <li v-for="{ name, index } in remaining" :key="index">
        <button class="badge" @click="$emit('pick', index)">{{ name }}</button>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped lang="scss">
.notice { margin: 0 0 20px; }

.badges {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

// Badge d'invité : bandeau de couleur en haut, trou de cordon au milieu.
.badge {
  width: 100%;
  height: 100%;
  min-height: 116px;
  padding: 46px 14px 18px;
  border: 0;
  border-radius: 14px;
  background:
    radial-gradient(circle at 50% 15px, $sun 6px, transparent 6.5px),
    linear-gradient($tomato 30px, $paper 30px);
  font: 400 23px/1.15 $font-display;
  @include long-words;
  transition: transform 0.18s;

  @include hover { transform: rotate(-3deg) scale(1.04); }
}

li:nth-child(3n + 2) .badge { background-image: radial-gradient(circle at 50% 15px, $sun 6px, transparent 6.5px), linear-gradient($blue 30px, $paper 30px); }
li:nth-child(3n) .badge { background-image: radial-gradient(circle at 50% 15px, $sun 6px, transparent 6.5px), linear-gradient($ink 30px, $paper 30px); }

.badge-leave-active { transition: opacity 0.3s, transform 0.3s; }
.badge-leave-to { opacity: 0; transform: translateY(-30px) rotate(12deg); }
</style>
