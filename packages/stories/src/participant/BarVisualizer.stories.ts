import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { BarVisualizer } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/BarVisualizer',
	component: BarVisualizer,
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
export const Listening: Story = {};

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
