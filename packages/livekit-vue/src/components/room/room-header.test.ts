import { mount } from '@vue/test-utils';
import { Room, RoomEvent, type RemoteParticipant } from 'livekit-client';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';

import { ParticipantCount, RoomContextProvider, RoomHeader } from '@/components';

function join(room: Room, identity: string): void {
	const participant = { identity, name: identity } as unknown as RemoteParticipant;

	room.remoteParticipants.set(identity, participant);
	room.emit(RoomEvent.ParticipantConnected, participant);
}

function inRoom(room: Room, child: () => ReturnType<typeof h>): ReturnType<typeof mount> {
	return mount(RoomContextProvider, { props: { room }, slots: { default: child } });
}

describe('ParticipantCount', () => {
	it('counts the local participant and everyone who joins', async () => {
		const room = new Room();
		const wrapper = inRoom(room, () => h(ParticipantCount));
		const count = wrapper.get('.lk-participant-count');

		expect(count.get('.lk-sr-only').text()).toBe('1 participant');

		join(room, 'ada');
		join(room, 'alan');
		await nextTick();

		expect(count.get('.lk-sr-only').text()).toBe('3 participants');
		expect(count.attributes('title')).toBe('3 participants');
	});

	it('renders the count through its slot, with its own labels', () => {
		const room = new Room();
		const wrapper = inRoom(room, () =>
			h(
				ParticipantCount,
				{ singularLabel: 'person', pluralLabel: 'people' },
				{ default: ({ count }: { count: number }) => h('b', `${count} here`) },
			),
		);

		expect(wrapper.get('.lk-participant-count b').text()).toBe('1 here');
		expect(wrapper.get('.lk-participant-count').attributes('title')).toBe('1 person');
	});
});

describe('RoomHeader', () => {
	it('shows the title and the participant count', () => {
		const wrapper = inRoom(new Room(), () => h(RoomHeader, { name: 'Standup' }));

		expect(wrapper.get('header.lk-room-header .lk-room-header-name').text()).toBe('Standup');
		expect(wrapper.find('.lk-room-header .lk-participant-count').exists()).toBe(true);
		expect(wrapper.get('.lk-room-header-end .lk-call-duration').text()).toBe('00:00:00');
	});

	it('leaves out an empty name, the count and the duration', () => {
		const wrapper = inRoom(new Room(), () =>
			h(RoomHeader, { participantCount: false, callDuration: false }),
		);

		expect(wrapper.find('.lk-room-header-name').exists()).toBe(false);
		expect(wrapper.find('.lk-participant-count').exists()).toBe(false);
		expect(wrapper.find('.lk-room-header-end').exists()).toBe(false);
	});

	it('renders its slots', () => {
		const wrapper = inRoom(new Room(), () =>
			h(
				RoomHeader,
				{ name: 'Standup' },
				{
					title: ({ title }: { title: string }) => h('h2', title),
					default: () => h('button', 'Invite'),
				},
			),
		);

		expect(wrapper.get('.lk-room-header h2').text()).toBe('Standup');
		expect(wrapper.get('.lk-room-header-end button').text()).toBe('Invite');
	});
});
