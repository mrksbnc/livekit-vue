import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

import { LIBRARY_SOURCE_ALIASES } from '../../livekit-vue/source-aliases.ts';
import { workerSource } from '../../livekit-vue/worker-source.ts';

export default defineConfig({
	plugins: [vue(), workerSource()],
	resolve: {
		alias: [...LIBRARY_SOURCE_ALIASES],
	},
});
