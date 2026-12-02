import { fileURLToPath } from 'node:url';

import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config';

export default defineConfig((env) =>
	mergeConfig(
		viteConfig(env),
		defineConfig({
			test: {
				environment: 'jsdom',
				passWithNoTests: true,
				exclude: [...configDefaults.exclude, 'e2e/**'],
				root: fileURLToPath(new URL('./', import.meta.url)),
				include: ['src/**/*.test.ts', 'vite/**/*.test.ts', 'playground/**/*.test.ts'],
				setupFiles: ['./test/setup.ts'],
				coverage: {
					provider: 'v8',
					reporter: ['text', 'json-summary', 'json', 'html'],
					reportOnFailure: true,
					include: ['src/**/*.{ts,vue}'],
					exclude: ['src/**/*.test.ts', 'src/**/*.stories.ts', 'src/**/index.ts'],
				},
			},
			resolve: {
				alias: {
					'@': fileURLToPath(new URL('./src', import.meta.url)),
				},
			},
		}),
	),
);
