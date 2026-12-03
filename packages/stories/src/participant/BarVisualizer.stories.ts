import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { BarVisualizer } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/BarVisualizer',
	component: BarVisualizer,
	// The visualizer takes the height of its parent.
	decorators: [
		(story) => () =>
			h('div', { style: { width: 'min(40rem, 90vw)', height: '10rem' } }, [h(story())]),
	],
	argTypes: {
		state: {
			description: 'The state of the agent. It sets which bars are highlighted.',
			control: 'select',
			options: [
				'disconnected',
				'connecting',
				'initializing',
				'idle',
				'listening',
				'thinking',
				'speaking',
			],
		},
		barCount: {
			description: 'The number of bars.',
			control: { type: 'range', min: 3, max: 21, step: 1 },
		},
		trackRef: {
			description: 'The audio track to show. It wins over `track`.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder' } },
		},
		track: {
			description: 'The audio track to show, without a track reference.',
			control: false,
			table: { type: { summary: 'LocalAudioTrack | RemoteAudioTrack' } },
		},
		options: {
			description: 'The `minHeight` and `maxHeight` of the bars, in percent.',
			control: 'object',
			table: { type: { summary: 'BarVisualizerOptions' } },
		},
		size: { description: 'The size of the visualizer.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'Replaces each bar. Gets `index`, `volume`, `highlighted` and `attrs`.',
			control: false,
		},
	},
	args: { state: 'listening', barCount: 7 },
} satisfies Meta<typeof BarVisualizer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The middle bar blinks. */
export const Listening: Story = {
	play: async ({ canvasElement }) => {
		const bars = [...canvasElement.getElementsByClassName('lk-audio-bar')];

		await expect(bars).toHaveLength(7);
		await expect(Math.min(...bars.map((bar) => bar.clientHeight))).toBeGreaterThan(0);
	},
};

/** The middle bar blinks. */
export const Thinking: Story = {
	args: { state: 'thinking' },
};

/** Two bars move between the sides. */
export const Connecting: Story = {
	args: { state: 'connecting' },
};

/** The default number of bars. */
export const ManyBars: Story = {
	args: { barCount: 15 },
};

/** In a narrow container, the bars and the gaps get narrower. */
export const Narrow: Story = {
	args: { barCount: 15 },
	decorators: [
		(story) => () =>
			h('div', { style: { width: '10rem', height: '100%', containerType: 'inline-size' } }, [
				h(story()),
			]),
	],
	play: async ({ canvasElement }) => {
		const [visualizer] = canvasElement.getElementsByClassName('lk-audio-bar-visualizer');
		const bars = [...canvasElement.getElementsByClassName('lk-audio-bar')];

		await expect(bars).toHaveLength(15);
		await expect(Math.min(...bars.map((bar) => bar.clientWidth))).toBeGreaterThan(0);
		await expect(visualizer?.scrollWidth).toBe(visualizer?.clientWidth);
	},
};
