import { mount, type VueWrapper } from '@vue/test-utils';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';
import { afterEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';

import { RaisedHands, RoomContextProvider } from '#/components/index.ts';

import { addRemote, lowerHandOf, raiseHandOf } from '../../../test/raised-hand.ts';

const mounted: VueWrapper[] = [];

function inRoom(room: Room, props: Record<string, unknown> = {}): VueWrapper {
	const wrapper = mount(RoomContextProvider, {
		props: { room },
		slots: { default: () => h(RaisedHands, props) },
		attachTo: document.body,
	});

	mounted.push(wrapper);

	return wrapper;
}

function names(wrapper: VueWrapper): string[] {
	return wrapper.findAll('.lk-raised-hands-list > li').map((item) => item.text());
}

describe('RaisedHands', () => {
	afterEach(() => {
		for (const wrapper of mounted.splice(0)) {
			wrapper.unmount();
		}
	});

	it('shows nothing without a raised hand, and keeps the live region', () => {
		const wrapper = inRoom(new Room());

		expect(wrapper.find('button').exists()).toBe(false);
		expect(wrapper.find('.lk-device-menu').exists()).toBe(false);
		expect(wrapper.get('[role="status"]').text()).toBe('');
	});

	it('names the hand that is up longest and counts the others', async () => {
		const room = new Room();
		const ada = addRemote(room, 'ada', 'Ada');
		const wrapper = inRoom(room);

		raiseHandOf(room, ada, 20);
		await nextTick();

		expect(wrapper.get('.lk-raised-hands-name').text()).toBe('Ada');
		expect(wrapper.find('.lk-raised-hands-more').exists()).toBe(false);

		raiseHandOf(room, addRemote(room, 'bob', 'Bob'), 10);
		raiseHandOf(room, addRemote(room, 'cy'), 30);
		await nextTick();

		expect(wrapper.get('.lk-raised-hands-name').text()).toBe('Bob');
		expect(wrapper.get('.lk-raised-hands-more').text()).toBe('+2');
		expect(wrapper.get('.lk-raised-hands-count').text()).toBe('3');
		expect(names(wrapper)).toEqual(['Bob', 'Ada', 'cy']);
	});

	it('calls the local participant by its label', async () => {
		const room = new Room();

		Object.assign(room, { state: ConnectionState.Connected });
		Object.assign(room.localParticipant, { identity: 'me', name: 'Me' });
		raiseHandOf(room, room.localParticipant, 10);

		expect(inRoom(room).get('.lk-raised-hands-name').text()).toBe('You');
		expect(inRoom(room, { youLabel: 'Du' }).get('.lk-raised-hands-name').text()).toBe('Du');
		await nextTick();
	});

	it('follows a new name', async () => {
		const room = new Room();
		const ada = addRemote(room, 'ada', 'Ada');

		raiseHandOf(room, ada, 10);

		const wrapper = inRoom(room);

		ada.name = 'Ada Lovelace';
		room.emit(RoomEvent.ParticipantNameChanged, 'Ada Lovelace', ada);
		await nextTick();

		expect(wrapper.get('.lk-raised-hands-name').text()).toBe('Ada Lovelace');
		expect(names(wrapper)).toEqual(['Ada Lovelace']);
	});

	it('opens the list, and closes it when the last hand goes down', async () => {
		const room = new Room();
		const ada = addRemote(room, 'ada', 'Ada');

		raiseHandOf(room, ada, 10);

		const wrapper = inRoom(room);
		const button = wrapper.get('button');

		expect(button.attributes('aria-expanded')).toBe('false');
		expect(wrapper.get('.lk-device-menu').attributes('data-lk-open')).toBe('false');

		await button.trigger('click');

		expect(button.attributes('aria-expanded')).toBe('true');
		expect(wrapper.get('.lk-device-menu').attributes('data-lk-open')).toBe('true');

		lowerHandOf(room, ada);
		await nextTick();

		expect(wrapper.find('button').exists()).toBe(false);

		raiseHandOf(room, ada, 20);
		await nextTick();

		expect(wrapper.get('button').attributes('aria-expanded')).toBe('false');
	});

	it('announces every hand that goes up', async () => {
		const room = new Room();
		const ada = addRemote(room, 'ada', 'Ada');

		raiseHandOf(room, addRemote(room, 'bob', 'Bob'), 10);

		const wrapper = inRoom(room);
		const status = wrapper.get('[role="status"]');

		expect(status.text()).toBe('');

		raiseHandOf(room, ada, 20);
		await nextTick();

		expect(status.text()).toBe('Ada raised a hand');

		lowerHandOf(room, ada);
		await nextTick();

		expect(status.text()).toBe('');

		raiseHandOf(room, ada, 30);
		await nextTick();

		expect(status.text()).toBe('Ada raised a hand');
	});

	it('leaves out the classes when it is unstyled', async () => {
		const room = new Room();

		raiseHandOf(room, addRemote(room, 'ada', 'Ada'), 10);

		const wrapper = inRoom(room, { unstyled: true });

		await nextTick();

		expect(wrapper.find('.lk-raised-hands-button').exists()).toBe(false);
		expect(wrapper.find('.lk-raised-hands-count').exists()).toBe(false);
		expect(wrapper.get('li').text()).toBe('Ada');
	});
});
