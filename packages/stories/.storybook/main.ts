import type { StorybookConfig } from '@storybook/vue3-vite';

const config: StorybookConfig = {
	stories: ['../src/**/*.mdx', '../src/**/*.stories.ts'],
	addons: [
		'@storybook/addon-docs',
		'@storybook/addon-a11y',
		'@storybook/addon-themes',
		'@storybook/addon-vitest',
	],
	core: { disableTelemetry: true },
	framework: {
		name: '@storybook/vue3-vite',
		options: { builder: { viteConfigPath: '.storybook/vite.config.ts' } },
	},
};

export default config;
