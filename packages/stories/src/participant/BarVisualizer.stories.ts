import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { BarVisualizer } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/BarVisualizer',
	component: BarVisualizer,
	argTypes: {
		state: {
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
		barCount: { control: { type: 'range', min: 3, max: 21, step: 1 } },
	},
	args: { state: 'listening', barCount: 7 },
} satisfies Meta<typeof BarVisualizer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Listening: Story = {};

export const Thinking: Story = {
	args: { state: 'thinking' },
};

export const Connecting: Story = {
	args: { state: 'connecting' },
};

export const ManyBars: Story = {
	args: { barCount: 15 },
};
