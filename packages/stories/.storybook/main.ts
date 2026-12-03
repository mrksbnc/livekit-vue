import type { StorybookConfig } from '@storybook/vue3-vite';
import remarkGfm from 'remark-gfm';

const config: StorybookConfig = {
	stories: ['../src/**/*.mdx', '../src/**/*.stories.ts'],
	addons: [
		{
			name: '@storybook/addon-docs',
			// MDX does not support Markdown tables without this plugin.
			options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
		},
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
