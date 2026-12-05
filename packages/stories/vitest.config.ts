import { fileURLToPath, URL } from 'node:url';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './.storybook/vite.config.ts';

// Each story renders in headless Chromium as a test: the story must mount without an error, its
// play function must pass, and the a11y check of preview.ts must find no violation.
export default mergeConfig(
	viteConfig,
	defineConfig({
		plugins: [storybookTest({ configDir: fileURLToPath(new URL('.storybook', import.meta.url)) })],
		test: {
			name: 'storybook',
			browser: {
				enabled: true,
				headless: true,
				provider: playwright(),
				instances: [{ browser: 'chromium' }],
			},
		},
	}),
);
