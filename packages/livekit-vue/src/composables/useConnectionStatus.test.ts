import { ConnectionState } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import { useConnectionState } from '#/composables/useConnectionState.ts';
import { useConnectionStatus } from '#/composables/useConnectionStatus.ts';

vi.mock('#/composables/useConnectionState.ts', () => ({ useConnectionState: vi.fn() }));

describe('useConnectionStatus', () => {
	const connectionState = ref(ConnectionState.Connecting);

	beforeEach(() => {
		connectionState.value = ConnectionState.Connecting;
		vi.mocked(useConnectionState).mockReturnValue({ connectionState } as never);
	});

	it.each([
		[ConnectionState.Connecting, 'Connecting...', 'lk-connection-connecting'],
		[ConnectionState.Connected, 'Connected', 'lk-connection-connected'],
		[ConnectionState.Disconnected, 'Disconnected', 'lk-connection-disconnected'],
		[ConnectionState.Reconnecting, 'Reconnecting...', 'lk-connection-reconnecting'],
	])('describes the %s state', (state, text, attribute) => {
		connectionState.value = state;

		const status = useConnectionStatus();

		expect(status.connectionState.value).toBe(state);
		expect(status.statusText.value).toBe(text);
		expect(status.attributes.value[attribute]).toBe(true);
		expect(Object.values(status.attributes.value).filter((value) => value === true)).toHaveLength(
			1,
		);
	});

	it('describes the signal reconnection without a flag', () => {
		connectionState.value = ConnectionState.SignalReconnecting;

		const status = useConnectionStatus();

		expect(status.statusText.value).toBe('Reconnecting to signal...');
		expect(Object.values(status.attributes.value).every((value) => value === false)).toBe(true);
	});

	it('uses a custom message when one is given', () => {
		const status = useConnectionStatus({
			statusMessages: { [ConnectionState.Connecting]: 'Joining' },
		});

		expect(status.statusText.value).toBe('Joining');

		connectionState.value = ConnectionState.Connected;

		expect(status.statusText.value).toBe('Connected');
		expect(status.isConnected.value).toBe(true);
	});
});
