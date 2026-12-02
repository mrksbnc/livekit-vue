import { fileURLToPath, URL } from 'node:url';

import type { Alias } from 'vite';

const SRC = fileURLToPath(new URL('./src', import.meta.url));

export const LIBRARY_SOURCE_ALIASES: readonly Alias[] = [
	{ find: /^@mrksbnc\/livekit-vue$/u, replacement: `${SRC}/index.ts` },
	{ find: /^@mrksbnc\/livekit-vue\/background$/u, replacement: `${SRC}/background/index.ts` },
	{ find: /^@mrksbnc\/livekit-vue\/krisp$/u, replacement: `${SRC}/krisp/index.ts` },
	{ find: /^@mrksbnc\/livekit-vue\/styles\.css$/u, replacement: `${SRC}/styles/index.scss` },
	{ find: /^@\//u, replacement: `${SRC}/` },
];
