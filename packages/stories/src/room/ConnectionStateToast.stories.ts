import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';
import { h, onMounted } from 'vue';

import { withToastStage } from '#stories/support/decorators.ts';
import { ConnectionStateToast } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/ConnectionStateToast',
	component: ConnectionStateToast,
	argTypes: {
		room: {
			description: 'The room to watch. Without it, the component reads the room context.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		size: { description: 'The size of the toast.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
	},
	args: {
		unstyled: false,
	},
	decorators: [withToastStage],
} satisfies Meta<typeof ConnectionStateToast>;

export default meta;

type Story = StoryObj<typeof meta>;

// The story sets the state of a room that never connects, and emits the change.
function renderState(state: ConnectionState): Story['render'] {
	return (args) => ({
		setup() {
			const room = new Room();

			onMounted(() => {
				Object.defineProperty(room, 'state', { value: state, configurable: true });
				room.emit(RoomEvent.ConnectionStateChanged, state);
			});

			return () => h(ConnectionStateToast, { ...args, room });
		},
	});
}

/** The room is connecting. The toast shows a spinner. */
export const Connecting: Story = {
	render: renderState(ConnectionState.Connecting),
};

/** The room lost its connection and tries again. The toast shows a spinner. */
export const Reconnecting: Story = {
	render: renderState(ConnectionState.Reconnecting),
};

/** The room is disconnected. */
export const Disconnected: Story = {
	render: renderState(ConnectionState.Disconnected),
};
