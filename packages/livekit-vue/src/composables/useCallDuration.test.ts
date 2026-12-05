import { mount } from '@vue/test-utils';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';

import { CallDuration, RoomContextProvider } from '#/components/index.ts';
import { formatCallDuration, useCallDuration } from '#/composables/useCallDuration.ts';

import { runInScope, stopScopes } from '../../test/scope.ts';

const NOW = new Date('2026-01-01T12:00:00Z');

function setState(room: Room, state: ConnectionState): void {
	room.state = state;
	room.emit(RoomEvent.ConnectionStateChanged, state);
}

describe('formatCallDuration', () => {
	it.each([
		[0, '00:00:00'],
		[59.9, '00:00:59'],
		[61, '00:01:01'],
		[3661, '01:01:01'],
		[90_000, '25:00:00'],
		[-5, '00:00:00'],
	])('formats %d seconds as %s', (seconds, text) => {
		expect(formatCallDuration(seconds)).toBe(text);
	});
});

describe('useCallDuration', () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: NOW });
	});

	afterEach(() => {
		stopScopes();
		vi.useRealTimers();
	});

	it('counts from the moment the room connects', async () => {
		const room = new Room();
		const { result } = runInScope(() => useCallDuration({ room }));

		await vi.advanceTimersByTimeAsync(5000);
		expect(result.startedAt.value).toBeUndefined();
		expect(result.text.value).toBe('00:00:00');

		setState(room, ConnectionState.Connected);
		await nextTick();
		await vi.advanceTimersByTimeAsync(61_000);

		expect(result.seconds.value).toBe(61);
		expect(result.text.value).toBe('00:01:01');
	});

	it('keeps counting while the room reconnects, and resets when it disconnects', async () => {
		const room = new Room();
		const { result } = runInScope(() => useCallDuration({ room }));

		setState(room, ConnectionState.Connected);
		await nextTick();
		await vi.advanceTimersByTimeAsync(10_000);
		setState(room, ConnectionState.Reconnecting);
		await vi.advanceTimersByTimeAsync(5000);
		setState(room, ConnectionState.Connected);
		await nextTick();
		expect(result.seconds.value).toBe(15);

		setState(room, ConnectionState.Disconnected);
		await nextTick();
		expect(result.seconds.value).toBe(0);

		await vi.advanceTimersByTimeAsync(5000);
		setState(room, ConnectionState.Connected);
		await nextTick();
		await vi.advanceTimersByTimeAsync(2000);
		expect(result.seconds.value).toBe(2);
	});

	it('counts from the join time when the room is already connected', () => {
		const room = new Room();

		room.state = ConnectionState.Connected;
		vi.spyOn(room.localParticipant, 'joinedAt', 'get').mockReturnValue(
			new Date(NOW.getTime() - 90_000),
		);
		const { result } = runInScope(() => useCallDuration({ room }));

		expect(result.text.value).toBe('00:01:30');
	});

	it.each([
		['missing', new Date(0)],
		['in the future', new Date(NOW.getTime() + 60_000)],
	])('counts from now when the join time is %s', (_name, joinedAt) => {
		const room = new Room();

		room.state = ConnectionState.Connected;
		vi.spyOn(room.localParticipant, 'joinedAt', 'get').mockReturnValue(joinedAt);
		const { result } = runInScope(() => useCallDuration({ room }));

		expect(result.seconds.value).toBe(0);
	});

	it('counts from startedAt, also when it changes', async () => {
		const room = new Room();
		const startedAt = ref<Date | number>(new Date(NOW.getTime() - 60_000));

		room.state = ConnectionState.Connected;
		const { result } = runInScope(() => useCallDuration({ room, startedAt }));

		expect(result.seconds.value).toBe(60);

		startedAt.value = NOW.getTime() - 3_600_000;
		await nextTick();
		expect(result.text.value).toBe('01:00:00');
	});

	it('stops when its scope stops', async () => {
		const room = new Room();

		room.state = ConnectionState.Connected;
		const { result, scope } = runInScope(() => useCallDuration({ room }));

		scope.stop();
		await vi.advanceTimersByTimeAsync(5000);

		expect(result.seconds.value).toBe(0);
		expect(vi.getTimerCount()).toBe(0);
	});
});

describe('CallDuration', () => {
	it('renders the duration as a timer, or its slot', () => {
		const room = new Room();
		const wrapper = mount(RoomContextProvider, {
			props: { room },
			slots: {
				default: () => [
					h(CallDuration),
					h(
						CallDuration,
						{ label: 'Elapsed' },
						{ default: ({ seconds }: { seconds: number }) => h('b', `${seconds} s`) },
					),
				],
			},
		});
		const [first, second] = wrapper.findAll('.lk-call-duration');

		expect(first?.attributes()).toMatchObject({ role: 'timer', 'aria-label': 'Call duration' });
		expect(first?.text()).toBe('00:00:00');
		expect(second?.get('b').text()).toBe('0 s');
		expect(second?.attributes('title')).toBe('Elapsed');
	});
});
