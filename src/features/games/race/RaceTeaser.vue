<script setup lang="ts">
/** Une course qui tourne en boucle, pour donner envie. Personne ne la gagne. */
import { onMounted, onUnmounted, ref } from 'vue';
import { STABLE } from './horses';
import { createScene } from './scene';
import { SPEED } from './track';

const canvas = ref<HTMLCanvasElement>();
let frame = 0;
let watcher: IntersectionObserver | undefined;

onMounted(() => {
  const draw = createScene(canvas.value!.getContext('2d')!);
  let time = 4000;
  const paint = (ms: number) => {
    time += ms;
    draw({
      runners: STABLE.map((_, i) => ({ x: time * SPEED + 70 * Math.sin(time / (2300 + i * 370) + i * 2), boosted: false })),
      lively: true,
    }, ms / 1000);
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return paint(16);

  let last = 0;
  const loop = (clock: number) => {
    paint(Math.min(50, clock - last));
    last = clock;
    frame = requestAnimationFrame(loop);
  };
  // Hors de l'écran, inutile de vider la batterie.
  watcher = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry!.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(loop); }
  });
  watcher.observe(canvas.value!);
});
onUnmounted(() => {
  watcher?.disconnect();
  cancelAnimationFrame(frame);
});
</script>

<template>
  <canvas ref="canvas" role="img" aria-label="Cinq montures au galop devant une tribune en fête" />
</template>

<style scoped lang="scss">
canvas { display: block; width: 100%; height: clamp(300px, 46svh, 420px); border-radius: $radius; }
</style>
