import { readFile } from 'node:fs/promises';

import { minify, transformWithOxc, type Plugin } from 'vite';

const QUERY = '?worker-source';

/**
 * Gives a TypeScript file as the text of a classic worker script, for an import that ends with
 * `?worker-source`. The library starts the worker from that text, so an app needs no build step
 * for it. A page that resolves the library through its source gets the same script as the
 * published package.
 *
 * The file can import and export types only, because a classic script has no modules.
 */
export function workerSource(): Plugin {
	return {
		name: 'livekit-vue:worker-source',
		enforce: 'pre',
		async load(id) {
			if (!id.endsWith(QUERY)) {
				return undefined;
			}

			const file = id.slice(0, -QUERY.length);

			this.addWatchFile(file);

			const transformed = await transformWithOxc(await readFile(file, 'utf8'), file, {
				lang: 'ts',
				target: 'es2022',
				sourcemap: false,
			});
			// A file that had only types to import or export keeps an empty export, which a script can
			// not have.
			const script = await minify(`${file}.js`, transformed.code.replace(/^export \{\};?$/mu, ''), {
				module: false,
			});

			if (script.errors.length > 0) {
				const reasons = script.errors.map((error) => error.message).join('; ');

				this.error(`${file} is not a classic script: ${reasons}`);
			}

			return { code: `export default ${JSON.stringify(script.code)};`, moduleType: 'js' };
		},
	};
}
