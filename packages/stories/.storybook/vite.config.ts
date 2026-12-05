import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

import { LIBRARY_SOURCE_ALIASES } from '../../livekit-vue/source-aliases.ts';

export default defineConfig({
	plugins: [vue()],
	resolve: {
		alias: [...LIBRARY_SOURCE_ALIASES],
	},
});
