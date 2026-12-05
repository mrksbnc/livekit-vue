import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig, type UserConfig } from 'vite';
import dts from 'vite-plugin-dts';

import { workerSource } from './worker-source.ts';

const source = fileURLToPath(new URL('./src/', import.meta.url));
const entry = fileURLToPath(new URL('./src/index.ts', import.meta.url));
const krispEntry = fileURLToPath(new URL('./src/krisp/index.ts', import.meta.url));
const backgroundEntry = fileURLToPath(new URL('./src/background/index.ts', import.meta.url));

const peers = ['vue', 'livekit-client'];

const umdGlobals: Record<string, string> = {
	vue: 'Vue',
	'livekit-client': 'LivekitClient',
};

function packagePattern(name: string): RegExp {
	return new RegExp(`^${name.replaceAll(/[/\\^$*+?.()|[\]{}]/gu, '\\$&')}(/.*)?$`, 'u');
}

const shared: UserConfig = {
	plugins: [vue(), workerSource()],
};

export default defineConfig(({ command, mode }): UserConfig => {
	if (mode === 'umd') {
		return {
			...shared,
			build: {
				emptyOutDir: false,
				target: 'es2022',
				sourcemap: true,
				lib: {
					entry,
					name: 'LivekitVue',
					formats: ['umd'],
					fileName: () => 'livekit-vue.umd.js',
					cssFileName: 'styles',
				},
				rolldownOptions: {
					external: peers.map(packagePattern),
					output: { globals: umdGlobals, exports: 'named' },
				},
			},
		};
	}

	return {
		...shared,
		plugins: [
			...(shared.plugins ?? []),
			...(command === 'build'
				? [
						dts({
							tsconfigPath: './tsconfig.app.json',
							entryRoot: 'src',
							// The type files get relative paths. The `imports` of package.json are for the
							// source, which the package does not publish.
							aliases: [{ find: /^#\//u, replacement: source }],
							outDirs: [
								{ dir: 'dist', moduleFormat: 'esm' },
								{ dir: 'dist', moduleFormat: 'cjs' },
							],
						}),
					]
				: []),
		],
		build: {
			target: 'es2022',
			sourcemap: true,
			lib: {
				entry: { 'livekit-vue': entry, krisp: krispEntry, background: backgroundEntry },
				formats: ['es', 'cjs'],
				fileName: (format, entryName) => `${entryName}.${format === 'es' ? 'js' : 'cjs'}`,
				cssFileName: 'styles',
			},
			rolldownOptions: {
				external: [
					...peers,
					'rxjs',
					'@livekit/components-core',
					'@livekit/krisp-noise-filter',
					'@livekit/track-processors',
					'@vueuse/core',
				].map(packagePattern),
				output: { exports: 'named' },
			},
		},
	};
});
