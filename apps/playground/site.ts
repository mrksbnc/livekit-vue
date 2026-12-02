export const REPOSITORY_URL = 'https://github.com/mrksbnc/livekit-vue';

export const STORYBOOK_URL: string =
	import.meta.env.VITE_STORYBOOK_URL ??
	(import.meta.env.DEV ? 'http://localhost:6006' : './storybook/');
