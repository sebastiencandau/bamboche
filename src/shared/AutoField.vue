<script setup lang="ts">
/** Champ enregistré tout seul dès qu'on le quitte. Vide, il envoie `null` pour effacer la valeur. */
const props = defineProps<{
  label: string;
  value?: string | number;
  type?: 'text' | 'number' | 'date' | 'time' | 'url';
  suffix?: string;
  placeholder?: string;
  maxlength?: number;
  max?: number;
  step?: number;
  required?: boolean;
}>();
const emit = defineEmits<{ save: [value: string | number | null] }>();

function change(event: Event) {
  const input = event.target as HTMLInputElement;
  const text = input.value.trim();
  if (!input.reportValidity() || (props.required && !text)) {
    input.value = String(props.value ?? '');
    return;
  }
  emit('save', text === '' ? null : props.type === 'number' ? Number(text) : text);
}
</script>

<template>
  <label class="field">
    {{ label }}
    <span class="control">
      <input
        :value="value"
        :type="type ?? 'text'"
        :inputmode="type === 'number' ? 'decimal' : undefined"
        :min="type === 'number' ? 0 : undefined"
        :max="max"
        :step="step"
        :maxlength="maxlength"
        :placeholder="placeholder"
        @change="change"
      />
      <span v-if="suffix" aria-hidden="true">{{ suffix }}</span>
    </span>
  </label>
</template>

<style scoped lang="scss">
.control { display: flex; align-items: center; gap: 8px; }
input { min-width: 0; }
</style>
