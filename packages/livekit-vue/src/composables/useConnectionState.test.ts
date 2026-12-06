import * as componentsCore from '@livekit/components-core';
import { ConnectionState, Room } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';

import { useConnectionState } from '#/composables/useConnectionState.ts';
import * as roomContext from '#/context/room.context.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, connectionStateObserver: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({
	useEnsureRoomContext: vi.fn(),
}));

describe('useConnectionState', () => {
	let room: Room;
	let states: Subject<ConnectionState>;

	beforeEach(() => {
		vi.clearAllMocks();
		room = new Room();
		states = new Subject<ConnectionState>();
		vi.spyOn(roomContext, 'useEnsureRoomContext').mockReturnValue(shallowRef<Room>(room));
		vi.mocked(componentsCore.connectionStateObserver).mockReturnValue(states);
	});

	it('should initialize with room.state value', () => {
		room.state = ConnectionState.Connected;

		const { connectionState } = useConnectionState({});

		expect(connectionState.value).toBe(ConnectionState.Connected);
	});

	it('should create connection state observable from the room', () => {
		useConnectionState({});

		expect(componentsCore.connectionStateObserver).toHaveBeenCalledWith(room);
	});

	it('should update connection state when observable emits', async () => {
		const { connectionState } = useConnectionState({});

		expect(connectionState.value).toBe(ConnectionState.Disconnected);

		states.next(ConnectionState.Connected);
		await nextTick();

		expect(connectionState.value).toBe(ConnectionState.Connected);
	});

	it('should handle errors from the observable', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		useConnectionState({});
		states.error(new Error('Test error'));
		await nextTick();

		expect(logSpy).toHaveBeenCalledWith('Connection state observer error:', expect.any(Error));
	});

	it('should accept a custom room in props', () => {
		const customRoom = new Room();

		useConnectionState({ room: customRoom });

		expect(roomContext.useEnsureRoomContext).toHaveBeenCalledWith(customRoom);
	});

	it('keeps the state of each room apart', () => {
		const other = new Room();
		const otherStates = new Subject<ConnectionState>();

		vi.mocked(roomContext.useEnsureRoomContext)
			.mockReturnValueOnce(shallowRef<Room>(room))
			.mockReturnValueOnce(shallowRef<Room>(other));
		vi.mocked(componentsCore.connectionStateObserver)
			.mockReturnValueOnce(states)
			.mockReturnValueOnce(otherStates);

		const first = useConnectionState({ room });
		const second = useConnectionState({ room: other });

		states.next(ConnectionState.Connected);

		expect(first.isConnected.value).toBe(true);
		expect(second.connectionState.value).toBe(ConnectionState.Disconnected);

		otherStates.next(ConnectionState.Reconnecting);

		expect(first.connectionState.value).toBe(ConnectionState.Connected);
		expect(second.isReconnecting.value).toBe(true);
	});

	it('should return connection state and derived state values', async () => {
		const result = useConnectionState({});

		states.next(ConnectionState.Connected);
		await nextTick();

		expect(result.connectionState.value).toBe(ConnectionState.Connected);
		expect(result.isConnected.value).toBe(true);
		expect(result.isConnecting.value).toBe(false);
		expect(result.isReconnecting.value).toBe(false);
		expect(result.isDisconnected.value).toBe(false);

		states.next(ConnectionState.Connecting);

		expect(result.isConnecting.value).toBe(true);

		states.next(ConnectionState.Disconnected);

		expect(result.isDisconnected.value).toBe(true);
	});

	it('should unsubscribe from the observable on cleanup', () => {
		const scope = effectScope();

		scope.run(() => useConnectionState({}));

		expect(states.observed).toBe(true);

		scope.stop();

		expect(states.observed).toBe(false);
	});
});
