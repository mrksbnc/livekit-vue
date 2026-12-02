import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

import { liveKitApi } from './server/livekit-api.ts';

export default defineConfig({
	plugins: [vue(), liveKitApi()],
	build: {
		// livekit-client alone is about 800 kB before gzip.
		chunkSizeWarningLimit: 1000,
	},
});
