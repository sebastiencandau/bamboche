<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { now } from '../game.service';

const props = defineProps<{ endsAt: number; seconds: number }>();

const left = ref(0);
const tick = () => { left.value = Math.max(0, props.endsAt - now()); };
let timer: ReturnType<typeof setInterval>;
onMounted(() => { tick(); timer = setInterval(tick, 100); });
onUnmounted(() => clearInterval(timer));

const shown = computed(() => Math.min(props.seconds, Math.ceil(left.value / 1000)));
</script>

<template>
  <div class="countdown" :class="{ hot: left < 4000 }" role="timer">
    <b>{{ shown }}</b>
    <span><i :style="{ transform: `scaleX(${Math.min(1, left / 1000 / seconds)})` }" /></span>
  </div>
</template>

<style scoped lang="scss">
.countdown {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;

  b { width: 2ch; font: 400 30px/1 $font-display; text-align: right; }

  span { flex: 1; height: 12px; overflow: hidden; border-radius: 9px; background: color-mix(in srgb, currentColor 20%, transparent); }
  i { display: block; height: 100%; background: currentColor; transform-origin: left; transition: transform 0.12s linear; }
}

.hot { animation: beat 0.5s infinite alternate; }
@keyframes beat { to { scale: 1.03; } }
</style>
