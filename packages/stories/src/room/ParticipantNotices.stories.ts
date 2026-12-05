import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant, Room, RoomEvent } from 'livekit-client';
import { fn } from 'storybook/test';
import { h, onMounted } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { ParticipantNotices } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/ParticipantNotices',
	component: ParticipantNotices,
	argTypes: {
		room: {
			description: 'The room to watch. Without it, the component reads the room context.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		duration: {
			description:
				'How long a notice stays, in milliseconds. `0` keeps it until it is dismissed. Read on mount.',
			control: { type: 'number', min: 0, step: 1000 },
			table: { defaultValue: { summary: '4000' } },
		},
		max: {
			description: 'The most notices at a time. A new notice pushes the oldest out. Read on mount.',
			control: { type: 'number', min: 1, step: 1 },
			table: { defaultValue: { summary: '3' } },
		},
		joinedLabel: {
			description: 'The text after the name of someone who joined.',
			control: 'text',
		},
		leftLabel: {
			description: 'The text after the name of someone who left.',
			control: 'text',
		},
		size: { description: 'The size of the notices.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes and the icon.', control: 'boolean' },
		...eventArgTypes({
			notice:
				'Emitted with each new notice. The slot of the same name replaces the content of each notice, and gets `notice` and `dismiss`.',
		}),
	},
	args: {
		duration: 0,
		max: 3,
		joinedLabel: 'joined',
		leftLabel: 'left',
		unstyled: false,
		onNotice: fn(),
	},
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

/** Ada joins, Alan joins, and Ada leaves. With `duration` 0, the notices stay. */
export const JoinAndLeave: Story = {
	render: (args) => ({
		setup() {
			const room = new Room();

			onMounted(() => {
				emit(room, RoomEvent.ParticipantConnected, 'ada', 'Ada Lovelace');
				emit(room, RoomEvent.ParticipantConnected, 'alan', 'Alan Turing');
				emit(room, RoomEvent.ParticipantDisconnected, 'ada', 'Ada Lovelace');
			});

			return () =>
				h('div', { style: 'position: relative; block-size: 16rem' }, [
					h(ParticipantNotices, { ...args, room }),
				]);
		},
	}),
};
