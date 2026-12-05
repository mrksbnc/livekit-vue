/// <reference types="vite/client" />

/** A TypeScript file as the text of a classic worker script. See `worker-source.ts`. */
declare module '*?worker-source' {
	const source: string;

	export default source;
}
