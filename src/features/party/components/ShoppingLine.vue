<script setup lang="ts">
import { computed } from 'vue';
import AutoField from '@/shared/AutoField.vue';
import { money, quantity } from '../format';
import type { Line } from '../shopping';

const props = defineProps<{ line: Line; removable?: boolean }>();
defineEmits<{ price: [value: unknown]; remove: [] }>();

// « Prix par bouteille » et pas « à l'unité » : à côté des verres par personne, on ne savait plus de quoi on parlait.
const priceLabel = computed(() => `Prix par ${({ kg: 'kilo', L: 'litre' })[props.line.unit] ?? props.line.unit.split(' ')[0]}`);
</script>

<template>
  <li>
    <p class="what">
      <span class="name">{{ line.name }}<strong>{{ quantity(line.amount, line.unit) }}</strong></span>
      <span class="cost">{{ line.cost === undefined ? '?' : money(line.cost) }}</span>
    </p>
    <div class="fields">
      <slot />
      <AutoField :label="priceLabel" type="number" suffix="€" :max="100000" :step="0.01" :value="line.price" @save="$emit('price', $event)" />
    </div>
    <button v-if="removable" class="btn-link" @click="$emit('remove')">Retirer</button>
  </li>
</template>

<style scoped lang="scss">
li { padding: 14px 0; border-bottom: 2px solid rgba($ink, 0.12); }
.what { display: flex; justify-content: space-between; gap: 14px; margin: 0 0 8px; font-size: 19px; line-height: 1.3; }
.name { min-width: 0; font-weight: 700; @include long-words; }
.what strong { display: block; color: $blue; }

.fields { display: flex; align-items: flex-end; gap: 14px; }
.fields :deep(.field) { flex: 1 1 0; min-width: 0; max-width: 190px; margin: 0; font-size: 15px; }
.cost { font-weight: 800; white-space: nowrap; }
</style>
