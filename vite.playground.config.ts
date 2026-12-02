import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vueDevTools from 'vite-plugin-vue-devtools';

// The playground runs the library from source, so a change shows up without a build.
export default defineConfig({
  root: fileURLToPath(new URL('./playground', import.meta.url)),
  envDir: fileURLToPath(new URL('./', import.meta.url)),
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
