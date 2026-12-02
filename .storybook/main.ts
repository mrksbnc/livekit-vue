import type { StorybookConfig } from '@storybook/vue3-vite';

const config: StorybookConfig = {
	stories: ['../stories/**/*.mdx', '../stories/**/*.stories.ts'],
	addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-themes'],
	core: { disableTelemetry: true },
	framework: {
		name: '@storybook/vue3-vite',
		options: { builder: { viteConfigPath: '.storybook/vite.config.ts' } },
	},
};

export default config;
