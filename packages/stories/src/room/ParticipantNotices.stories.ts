import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant, Room, RoomEvent } from 'livekit-client';
import { h, onMounted } from 'vue';

import { ParticipantNotices } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/ParticipantNotices',
	component: ParticipantNotices,
} satisfies Meta<typeof ParticipantNotices>;

export default meta;

type Story = StoryObj<typeof meta>;

// A remote participant needs a signal connection, so the story sends a plain participant. The
// notices read only its identity and its name.
function emit(room: Room, event: RoomEvent, identity: string, name: string): void {
	// Reflect.apply calls emit with the room as `this`.
	// oxlint-disable-next-line typescript/unbound-method
	Reflect.apply(room.emit, room, [event, new Participant(`PA_${identity}`, identity, name)]);
}

/** Ada joins, Alan joins, and Ada leaves. The notices stay until the story reloads. */
export const JoinAndLeave: Story = {
	render: () => ({
		setup() {
			const room = new Room();

			onMounted(() => {
				emit(room, RoomEvent.ParticipantConnected, 'ada', 'Ada Lovelace');
				emit(room, RoomEvent.ParticipantConnected, 'alan', 'Alan Turing');
				emit(room, RoomEvent.ParticipantDisconnected, 'ada', 'Ada Lovelace');
			});

			return () =>
				h('div', { style: 'position: relative; block-size: 16rem' }, [
					h(ParticipantNotices, { room, duration: 0 }),
				]);
		},
	}),
};
