import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators';
import { AudioOutputToggle } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/AudioOutputToggle',
	component: AudioOutputToggle,
	decorators: [withRoom],
	args: {
		showIcon: true,
		onChange: fn(),
	},
} satisfies Meta<typeof AudioOutputToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

function withLabel(label: string): Story['render'] {
	return (args) => ({
		setup() {
			return () => h(AudioOutputToggle, args, { default: () => label });
		},
	});
}

export const Speaker: Story = {
	render: withLabel('Speaker'),
};

export const Muted: Story = {
	args: { enabled: false },
	render: withLabel('Speaker'),
};

export const IconOnly: Story = {
	render: (args) => ({
		setup() {
			return () => h(AudioOutputToggle, { ...args, 'aria-label': 'Speaker' });
		},
	}),
};
