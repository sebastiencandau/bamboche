import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // chemins relatifs : marche sous /bamboche/ comme ailleurs
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  css: {
    preprocessorOptions: {
      scss: { additionalData: '@use "@/styles/tokens" as *;\n' },
    },
  },
});
