import { withThemeByDataAttribute } from '@storybook/addon-themes';
import type { Preview } from '@storybook/vue3-vite';
import { SyntaxHighlighter } from 'storybook/internal/components';

import '@mrksbnc/livekit-vue/styles.css';

import './preview.css';
import { vue } from './vue-syntax';

SyntaxHighlighter.registerLanguage('vue', vue);

const preview: Preview = {
	tags: ['autodocs'],
	parameters: {
		layout: 'centered',
		controls: { expanded: true },
		a11y: { test: 'error' },
	},
	globalTypes: {
		participantCount: {
			description: 'Simulated participants in a room story',
			toolbar: {
				title: 'Participants',
				icon: 'users',
				items: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '12', '16', '20'],
				dynamicTitle: true,
			},
		},
	},
	initialGlobals: {
		participantCount: '4',
	},
	decorators: [
		withThemeByDataAttribute({
			themes: { dark: 'dark', light: 'light' },
			defaultTheme: 'dark',
			attributeName: 'data-lk-theme',
		}),
	],
};

export default preview;
