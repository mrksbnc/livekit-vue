import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import { ConnectionStatus } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/ConnectionStatus',
	component: ConnectionStatus,
	decorators: [withRoom],
	argTypes: {
		room: {
			description: 'The room to watch. Without it, the component reads the room context.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		size: { description: 'The size of the text.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'Replaces the text. Gets `connectionState`.',
			control: false,
		},
	},
	args: {
		unstyled: false,
	},
} satisfies Meta<typeof ConnectionStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The connection state of the room, as text. */
export const Default: Story = {};

/** A label for each connection state, through the default slot. */
export const WithLabel: Story = {
	render: (args) => ({
		setup() {
			return () =>
				h(ConnectionStatus, args, {
					default: ({ connectionState }: { connectionState: string }) =>
						connectionState === 'connected' ? 'Online' : 'Offline',
				});
		},
	}),
};
