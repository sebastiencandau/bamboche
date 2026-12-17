<script setup lang="ts">
import { type RouteLocationRaw, RouterLink } from 'vue-router';
import type { Section, Tile } from '../steps';

/** Les cases d'une fête. Sans `to`, elles ne mènent nulle part : c'est l'exemple de l'accueil. */
defineProps<{ tiles: Tile[]; to?: (section: Section) => RouteLocationRaw }>();
</script>

<template>
  <ul class="tiles">
    <li v-for="tile in tiles" :key="tile.section">
      <component :is="to ? RouterLink : 'div'" v-bind="to && { to: to(tile.section) }" class="tile" :class="[tile.state, tile.section]">
        <span class="title">{{ tile.title }}</span>
        <span class="summary">{{ tile.summary }}</span>
        <span v-if="tile.detail" class="detail">{{ tile.detail }}</span>
      </component>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.tiles {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;

  @media (max-width: 700px) { grid-template-columns: 1fr 1fr; }
  @media (max-width: 350px) { grid-template-columns: 1fr; }
}

// Vide : pointillés. Commencée : papier. Terminée : en couleur. La fête s'allume case par case.
.tile {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 148px;
  padding: 16px 18px;
  border: 3px solid transparent;
  border-radius: $radius;
  background: $paper;
  text-decoration: none;
  transition: transform 0.18s;
  @include long-words;
  @include hover { transform: rotate(-1deg) scale(1.02); }

  &.empty { border: 3px dashed rgba($ink, 0.45); background: none; }

  &.done { background: $blue; color: $paper; }
  &.done.place, &.done.budget { background: $tomato; }
  &.done.guests { background: $ink; }
}

.title { margin-bottom: auto; padding-bottom: 14px; font: 400 23px/1.1 $font-display; }
.summary { font-size: 18px; font-weight: 700; line-height: 1.25; hyphens: manual; }
.detail {
  display: -webkit-box;
  overflow: hidden;
  font-size: 15px;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}
</style>
