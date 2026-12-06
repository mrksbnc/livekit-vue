import { connectionStateObserver, log } from '@livekit/components-core';
import { ConnectionState, type Room } from 'livekit-client';
import { computed, ref, watchEffect, type ComputedRef, type Ref } from 'vue';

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
	const connectionState = ref<ConnectionState>(ConnectionState.Disconnected);

	const observable = computed<ReturnType<typeof connectionStateObserver>>(() => {
		return connectionStateObserver(roomEnsured.value);
	});

	const isConnecting = computed<boolean>(() => {
		return connectionState.value === ConnectionState.Connecting;
	});

	const isConnected = computed<boolean>(() => {
		return connectionState.value === ConnectionState.Connected;
	});

	const isReconnecting = computed<boolean>(() => {
		return connectionState.value === ConnectionState.Reconnecting;
	});

	const isDisconnected = computed<boolean>(() => {
		return connectionState.value === ConnectionState.Disconnected;
	});

	watchEffect((onCleanup): void => {
		connectionState.value = roomEnsured.value.state;

		const subscription = observable.value.subscribe({
			next: (state: ConnectionState): void => {
				connectionState.value = state;
			},
			error: (err: unknown): void => {
				log.error('Connection state observer error:', err);
			},
		});

		onCleanup((): void => {
			subscription.unsubscribe();
		});
	});

	const result: UseConnectionState = {
		connectionState,
		isConnecting,
		isConnected,
		isReconnecting,
		isDisconnected,
	};

	return result;
}
