import { connectionStateObserver, log } from '@livekit/components-core';
import type { ConnectionState, Room } from 'livekit-client';
import { computed, watchEffect, type ComputedRef, type Ref } from 'vue';

import {
	createConnectionStateContext,
	useMaybeConnectionStateContext,
} from '#/context/connection-state.context.ts';
import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface ConnectionStateProps {
	readonly room?: Room;
}

export interface UseConnectionState {
	readonly connectionState: Ref<ConnectionState>;
	readonly isConnecting: ComputedRef<boolean>;
	readonly isConnected: ComputedRef<boolean>;
	readonly isReconnecting: ComputedRef<boolean>;
	readonly isDisconnected: ComputedRef<boolean>;
}

export function useConnectionState(props: ConnectionStateProps = {}): UseConnectionState {
	const roomEnsured = useEnsureRoomContext(props.room);
	const connectionStateContext = useMaybeConnectionStateContext() ?? createConnectionStateContext();

	const observable = computed<ReturnType<typeof connectionStateObserver>>(() => {
		return connectionStateObserver(roomEnsured.value);
	});

	watchEffect((onCleanup): void => {
		connectionStateContext.setConnectionState(roomEnsured.value.state);

		const subscription = observable.value.subscribe({
			next: (state: ConnectionState): void => {
				connectionStateContext.setConnectionState(state);
			},
			error: (err: unknown): void => {
				log.error('Connection state observer error:', err);
			},
		});

		onCleanup((): void => {
			subscription.unsubscribe();
		});
	});

	const connectionState: UseConnectionState = {
		connectionState: connectionStateContext.state.connectionState,
		isConnecting: connectionStateContext.isConnecting,
		isConnected: connectionStateContext.isConnected,
		isReconnecting: connectionStateContext.isReconnecting,
		isDisconnected: connectionStateContext.isDisconnected,
	};

	return connectionState;
}
