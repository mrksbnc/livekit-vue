import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

import { LIBRARY_SOURCE_ALIASES } from '../../livekit-vue/source-aliases';

export default defineConfig({
	plugins: [vue()],
	resolve: {
		alias: [
			...LIBRARY_SOURCE_ALIASES,
			{ find: /^#stories\//u, replacement: fileURLToPath(new URL('../src/', import.meta.url)) },
		],
	},
});
