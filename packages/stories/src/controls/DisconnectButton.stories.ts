import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import { DisconnectButton } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/DisconnectButton',
	component: DisconnectButton,
	decorators: [withRoom],
	argTypes: {
		stopTracks: {
			description: 'Stops the local tracks when the room disconnects.',
			control: 'boolean',
		},
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The label.', control: false },
	},
	args: { stopTracks: true },
	render: (args) => ({
		setup() {
			return () => h(DisconnectButton, args, { default: () => 'Leave room' });
		},
	}),
} satisfies Meta<typeof DisconnectButton>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A button that leaves the room. */
export const Default: Story = {};
