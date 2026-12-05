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
	// The favicon of the site is the favicon of Storybook.
	staticDirs: ['../../../apps/playground/public'],
	framework: {
		name: '@storybook/vue3-vite',
		options: { builder: { viteConfigPath: '.storybook/vite.config.ts' } },
	},
};

export default config;
