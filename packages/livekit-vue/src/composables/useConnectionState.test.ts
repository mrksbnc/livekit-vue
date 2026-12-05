import * as componentsCore from '@livekit/components-core';
import { ConnectionState, Room } from 'livekit-client';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';

import { useConnectionState } from '#/composables/useConnectionState.ts';
import * as connectionStateContext from '#/context/connection-state.context.ts';
import * as roomContext from '#/context/room.context.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, connectionStateObserver: vi.fn() };
});

vi.mock('#/context/room.context.ts', () => ({
	useEnsureRoomContext: vi.fn(),
}));

vi.mock('#/context/connection-state.context.ts', async (importOriginal) => {
	const actual = await importOriginal<typeof connectionStateContext>();

	return { ...actual, useMaybeConnectionStateContext: vi.fn() };
});

describe('useConnectionState', () => {
	let room: Room;
	let states: Subject<ConnectionState>;
	let context: connectionStateContext.ConnectionStateContext;

	beforeEach(() => {
		vi.clearAllMocks();
		room = new Room();
		states = new Subject<ConnectionState>();
		context = connectionStateContext.createConnectionStateContext();
		vi.spyOn(context, 'setConnectionState');
		vi.spyOn(roomContext, 'useEnsureRoomContext').mockReturnValue(shallowRef<Room>(room));
		vi.mocked(connectionStateContext.useMaybeConnectionStateContext).mockReturnValue(context);
		vi.mocked(componentsCore.connectionStateObserver).mockReturnValue(states);
	});

	it('should initialize with room.state value', () => {
		room.state = ConnectionState.Connected;

		useConnectionState({});

		expect(context.setConnectionState).toHaveBeenCalledWith(ConnectionState.Connected);
	});

	it('should create connection state observable from the room', () => {
		useConnectionState({});

		expect(componentsCore.connectionStateObserver).toHaveBeenCalledWith(room);
	});

	it('should update connection state when observable emits', async () => {
		useConnectionState({});

		expect(context.state.connectionState.value).toBe(ConnectionState.Disconnected);

		states.next(ConnectionState.Connected);
		await nextTick();

		expect(context.state.connectionState.value).toBe(ConnectionState.Connected);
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

	it('should create a connection state context when none is provided', () => {
		vi.mocked(connectionStateContext.useMaybeConnectionStateContext).mockReturnValue(undefined);

		const result = useConnectionState({});

		expect(result.connectionState.value).toBe(ConnectionState.Disconnected);
		expect(result.connectionState).not.toBe(context.state.connectionState);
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
	});

	it('should unsubscribe from the observable on cleanup', () => {
		const scope = effectScope();

		scope.run(() => useConnectionState({}));

		expect(states.observed).toBe(true);

		scope.stop();

		expect(states.observed).toBe(false);
	});
});
