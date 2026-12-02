import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';
import { h, onMounted } from 'vue';

import { ConnectionStateToast } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/ConnectionStateToast',
	component: ConnectionStateToast,
} satisfies Meta<typeof ConnectionStateToast>;

export default meta;

type Story = StoryObj<typeof meta>;

function renderState(state: ConnectionState): Story['render'] {
	return () => ({
		setup() {
			const room = new Room();

			onMounted(() => {
				Object.defineProperty(room, 'state', { value: state, configurable: true });
				room.emit(RoomEvent.ConnectionStateChanged, state);
			});

			return () => h(ConnectionStateToast, { room });
		},
	});
}

export const Connecting: Story = {
	render: renderState(ConnectionState.Connecting),
};

export const Reconnecting: Story = {
	render: renderState(ConnectionState.Reconnecting),
};

export const Disconnected: Story = {
	render: renderState(ConnectionState.Disconnected),
};
