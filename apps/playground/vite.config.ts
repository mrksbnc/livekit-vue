import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import vueDevTools from 'vite-plugin-vue-devtools';

import { LIBRARY_SOURCE_ALIASES } from '../../packages/livekit-vue/source-aliases.ts';
import { liveKitToken } from './vite/livekit-token.ts';

const envDir = fileURLToPath(new URL('../../', import.meta.url));

export default defineConfig({
	base: './',
	envDir,
	plugins: [vue(), vueDevTools(), liveKitToken(envDir)],
	resolve: {
		alias: [...LIBRARY_SOURCE_ALIASES],
	},
});
