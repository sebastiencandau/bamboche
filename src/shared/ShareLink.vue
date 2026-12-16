<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue';
import { type RouteLocationRaw, useRouter } from 'vue-router';

const QrCode = defineAsyncComponent(() => import('./QrCode.vue'));

const props = defineProps<{ to: RouteLocationRaw; title: string; qr?: boolean }>();

const router = useRouter();
const url = computed(() => new URL(router.resolve(props.to).href, location.href).href);

const field = ref<HTMLInputElement>();
const copied = ref(false);
const canShare = 'share' in navigator;

async function copy() {
  try {
    await navigator.clipboard.writeText(url.value);
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch (error) {
    console.error(error);
    field.value?.focus(); // copie automatique refusée : le lien est sélectionné, prêt à copier
  }
}

const share = () => navigator.share({ title: props.title, url: url.value }).catch(() => { /* partage annulé */ });
</script>

<template>
  <div class="card share">
    <QrCode v-if="qr" class="qr" :text="url" label="QR code du lien" />
    <input ref="field" :value="url" readonly aria-label="Lien à partager" @focus="($event.target as HTMLInputElement).select()" />
    <div class="buttons">
      <button class="btn" @click="copy">{{ copied ? 'Copié !' : 'Copier le lien' }}</button>
      <button v-if="canShare" class="btn" @click="share">Partager</button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.share { background: $pink; }
.qr { display: block; width: min(100%, 240px); margin: 0 auto 16px; border-radius: 12px; background: $paper; }

input {
  width: 100%;
  padding: 12px 14px;
  border: 0;
  border-radius: 10px;
  background: $paper;
  font-weight: 600;
  text-overflow: ellipsis;
}

.buttons { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
</style>
