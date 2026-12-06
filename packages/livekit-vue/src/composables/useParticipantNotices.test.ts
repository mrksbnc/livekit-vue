import { mount } from '@vue/test-utils';
import { Room, RoomEvent, type RemoteParticipant } from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';

import { ParticipantNotices, RoomContextProvider } from '#/components/index.ts';
import {
	DEFAULT_PARTICIPANT_NOTICE_DURATION,
	useParticipantNotices,
} from '#/composables/useParticipantNotices.ts';

import { runInScope, stopScopes } from '../../test/scope.ts';

function person(identity: string, name = ''): RemoteParticipant {
	return { identity, name } as unknown as RemoteParticipant;
}

describe('useParticipantNotices', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		stopScopes();
		vi.useRealTimers();
	});

	it('adds a notice when someone joins or leaves, with the name or the identity', () => {
		const room = new Room();
		const onNotice = vi.fn();
		const { result } = runInScope(() => useParticipantNotices({ room, onNotice }));

		room.emit(RoomEvent.ParticipantConnected, person('ada', 'Ada Lovelace'));
		room.emit(RoomEvent.ParticipantDisconnected, person('grace-1'));

		expect(result.notices.value.map(({ kind, name }) => `${kind} ${name}`)).toEqual([
			'joined Ada Lovelace',
			'left grace-1',
		]);
		expect(onNotice).toHaveBeenCalledTimes(2);
	});

	it('removes a notice after its duration', () => {
		const room = new Room();
		const { result } = runInScope(() => useParticipantNotices({ room }));

		room.emit(RoomEvent.ParticipantConnected, person('ada'));
		vi.advanceTimersByTime(DEFAULT_PARTICIPANT_NOTICE_DURATION - 1);

		expect(result.notices.value).toHaveLength(1);

		vi.advanceTimersByTime(1);

		expect(result.notices.value).toHaveLength(0);
	});

	it('keeps a notice with a duration of 0 until it is dismissed', () => {
		const room = new Room();
		const { result } = runInScope(() => useParticipantNotices({ room, duration: 0 }));

		room.emit(RoomEvent.ParticipantConnected, person('ada'));
		vi.advanceTimersByTime(60_000);

		const [notice] = result.notices.value;

		expect(notice).toBeDefined();

		result.dismiss(notice?.id ?? '');

		expect(result.notices.value).toHaveLength(0);
	});

	it('keeps at most max notices, and drops the oldest', () => {
		const room = new Room();
		const { result } = runInScope(() => useParticipantNotices({ room, max: 2 }));

		for (const identity of ['a', 'b', 'c']) {
			room.emit(RoomEvent.ParticipantConnected, person(identity));
		}

		expect(result.notices.value.map((notice) => notice.name)).toEqual(['b', 'c']);
	});

	it('keeps only the newest notice when max is 1', () => {
		const room = new Room();
		const { result } = runInScope(() => useParticipantNotices({ room, max: 1 }));

		room.emit(RoomEvent.ParticipantConnected, person('a'));
		room.emit(RoomEvent.ParticipantConnected, person('b'));

		expect(result.notices.value.map((notice) => notice.name)).toEqual(['b']);
	});

	it('reads the duration and the most notices for each notice', () => {
		const room = new Room();
		const props = { room, duration: 1000, max: 3 };
		const { result } = runInScope(() => useParticipantNotices(props));

		room.emit(RoomEvent.ParticipantConnected, person('a'));
		room.emit(RoomEvent.ParticipantConnected, person('b'));
		props.duration = 5000;
		props.max = 1;
		room.emit(RoomEvent.ParticipantConnected, person('c'));

		expect(result.notices.value.map(({ name }) => name)).toEqual(['c']);

		vi.advanceTimersByTime(4999);

		expect(result.notices.value).toHaveLength(1);

		vi.advanceTimersByTime(1);

		expect(result.notices.value).toHaveLength(0);
	});

	it('clears the notices when the room disconnects', () => {
		const room = new Room();
		const { result } = runInScope(() => useParticipantNotices({ room }));

		room.emit(RoomEvent.ParticipantConnected, person('ada'));
		room.emit(RoomEvent.Disconnected);

		expect(result.notices.value).toHaveLength(0);
	});

	it('stops listening when its scope stops', () => {
		const room = new Room();
		const onNotice = vi.fn();
		const { scope } = runInScope(() => useParticipantNotices({ room, onNotice }));

		scope.stop();
		room.emit(RoomEvent.ParticipantConnected, person('ada'));

		expect(onNotice).not.toHaveBeenCalled();
	});
});

describe('ParticipantNotices', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('gives a notice the duration and the most notices that it has then', async () => {
		vi.useFakeTimers();

		const room = new Room();
		const wrapper = mount(ParticipantNotices, { props: { room, duration: 1000, max: 3 } });

		await wrapper.setProps({ duration: 0, max: 1 });
		room.emit(RoomEvent.ParticipantConnected, person('ada', 'Ada'));
		room.emit(RoomEvent.ParticipantConnected, person('alan', 'Alan'));
		vi.advanceTimersByTime(60_000);
		await nextTick();

		expect(wrapper.findAll('.lk-participant-notice').map((item) => item.text())).toEqual([
			'Alan joined',
		]);
	});

	it('renders each notice with its kind, and emits it', async () => {
		const room = new Room();
		const notices: unknown[] = [];
		const wrapper = mount(RoomContextProvider, {
			props: { room },
			slots: {
				default: () =>
					h(ParticipantNotices, {
						leftLabel: 'left the call',
						onNotice: (notice: unknown) => notices.push(notice),
					}),
			},
		});

		room.emit(RoomEvent.ParticipantConnected, person('ada', 'Ada'));
		room.emit(RoomEvent.ParticipantDisconnected, person('alan', 'Alan'));
		await nextTick();

		const items = wrapper.findAll('.lk-participant-notice');

		expect(wrapper.get('.lk-participant-notices').attributes('aria-live')).toBe('polite');
		expect(items.map((item) => item.attributes('data-lk-notice-kind'))).toEqual(['joined', 'left']);
		expect(items.map((item) => item.text())).toEqual(['Ada joined', 'Alan left the call']);
		expect(notices).toHaveLength(2);
	});

	it('renders a notice through the notice slot', async () => {
		const room = new Room();
		const wrapper = mount(RoomContextProvider, {
			props: { room },
			slots: {
				default: () =>
					h(ParticipantNotices, null, {
						notice: ({ notice }: { notice: { name: string } }) => h('em', `${notice.name} is here`),
					}),
			},
		});

		room.emit(RoomEvent.ParticipantConnected, person('ada', 'Ada'));
		await nextTick();

		expect(wrapper.get('.lk-participant-notice em').text()).toBe('Ada is here');
	});
});
