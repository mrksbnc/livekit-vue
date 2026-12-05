import { ConnectionState } from 'livekit-client';
import { computed, type ComputedRef } from 'vue';

import { useConnectionState, type ConnectionStateProps } from './useConnectionState.ts';

export interface UseConnectionStatus {
	readonly connectionState: ComputedRef<ConnectionState>;
	readonly statusText: ComputedRef<string>;
	readonly isConnecting: ComputedRef<boolean>;
	readonly isConnected: ComputedRef<boolean>;
	readonly isReconnecting: ComputedRef<boolean>;
	readonly isDisconnected: ComputedRef<boolean>;
	readonly attributes: ComputedRef<Record<string, unknown>>;
}

export interface ConnectionStatusProps extends ConnectionStateProps {
	readonly statusMessages?: Partial<Record<ConnectionState, string>>;
}

const DEFAULT_STATUS_MESSAGES: Readonly<Record<ConnectionState, string>> = {
	[ConnectionState.Connecting]: 'Connecting...',
	[ConnectionState.Connected]: 'Connected',
	[ConnectionState.Disconnected]: 'Disconnected',
	[ConnectionState.Reconnecting]: 'Reconnecting...',
	[ConnectionState.SignalReconnecting]: 'Reconnecting to signal...',
};

export function useConnectionStatus(props: ConnectionStatusProps = {}): UseConnectionStatus {
	const { connectionState } = useConnectionState({ room: props.room });

	const currentState = computed<ConnectionState>(() => {
		return connectionState.value;
	});

	const statusText = computed<string>(() => {
		const customMessage = props.statusMessages?.[connectionState.value];

		return customMessage ?? DEFAULT_STATUS_MESSAGES[connectionState.value];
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

	const attributes = computed<Record<string, unknown>>(() => {
		return {
			'lk-connection-connected': isConnected.value,
			'lk-connection-connecting': isConnecting.value,
			'lk-connection-disconnected': isDisconnected.value,
			'lk-connection-reconnecting': isReconnecting.value,
		};
	});

	const connectionStatus: UseConnectionStatus = {
		connectionState: currentState,
		statusText,
		isConnecting,
		isConnected,
		isReconnecting,
		isDisconnected,
		attributes,
	};

	return connectionStatus;
}
