import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import vueDevTools from 'vite-plugin-vue-devtools';

import { liveKitToken } from './vite/livekit-token';

const envDir = fileURLToPath(new URL('./', import.meta.url));

export default defineConfig({
	root: fileURLToPath(new URL('./playground', import.meta.url)),
	base: './',
	envDir,
	plugins: [vue(), vueDevTools(), liveKitToken(envDir)],
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},
});
