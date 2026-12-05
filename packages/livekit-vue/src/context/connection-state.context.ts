import { createInjectionState } from '@vueuse/core';
import { ConnectionState } from 'livekit-client';
import { computed, ref, type ComputedRef, type Ref } from 'vue';

import { NoContextDataProvidedError } from './error.ts';

export interface ConnectionStateContextState {
	readonly connectionState: Ref<ConnectionState>;
}

export interface ConnectionStateContext {
	readonly state: ConnectionStateContextState;
	readonly isConnecting: ComputedRef<boolean>;
	readonly isConnected: ComputedRef<boolean>;
	readonly isReconnecting: ComputedRef<boolean>;
	readonly isDisconnected: ComputedRef<boolean>;
	readonly setConnectionState: (state: ConnectionState) => void;
}

export function createConnectionStateContext(
	initialState?: Partial<ConnectionStateContextState>,
): ConnectionStateContext {
	const state: ConnectionStateContextState = {
		connectionState:
			initialState?.connectionState ?? ref<ConnectionState>(ConnectionState.Disconnected),
	};

	const isConnecting = computed<boolean>(() => {
		return state.connectionState.value === ConnectionState.Connecting;
	});

	const isConnected = computed<boolean>(() => {
		return state.connectionState.value === ConnectionState.Connected;
	});

	const isReconnecting = computed<boolean>(() => {
		return state.connectionState.value === ConnectionState.Reconnecting;
	});

	const isDisconnected = computed<boolean>(() => {
		return state.connectionState.value === ConnectionState.Disconnected;
	});

	function setConnectionState(connectionState: ConnectionState): void {
		state.connectionState.value = connectionState;
	}

	const context: ConnectionStateContext = {
		state,
		isConnecting,
		isConnected,
		isReconnecting,
		isDisconnected,
		setConnectionState,
	};

	return context;
}

const [useProvideConnectionStateContext, useConnectionStateContextRaw] = createInjectionState(
	createConnectionStateContext,
);

export { useConnectionStateContextRaw, useProvideConnectionStateContext };

export function useMaybeConnectionStateContext(): ConnectionStateContext | undefined {
	return useConnectionStateContextRaw();
}

export function useConnectionStateContext(): ConnectionStateContext {
	const context = useMaybeConnectionStateContext();

	if (context === undefined) {
		throw new NoContextDataProvidedError(
			'Please call `useProvideConnectionStateContext` on the appropriate parent component',
		);
	}

	return context;
}
