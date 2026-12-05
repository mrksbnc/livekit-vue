import { setupDisconnectButton } from '@livekit/components-core';
import { ConnectionState } from 'livekit-client';
import { computed, type ComputedRef } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

import { useConnectionState } from './useConnectionState.ts';

export interface UseDisconnectButtonProps {
	readonly stopTracks?: boolean;
}

export interface UseDisconnectButton {
	readonly disabled: ComputedRef<boolean>;
	readonly onClick: () => void;
}

export function useDisconnectButton(props: UseDisconnectButtonProps = {}): UseDisconnectButton {
	const room = useEnsureRoomContext();
	const { connectionState } = useConnectionState({
		room: room.value,
	});

	const setup = computed<ReturnType<typeof setupDisconnectButton>>(() => {
		return setupDisconnectButton(room.value);
	});

	const disabled = computed<boolean>(() => {
		return connectionState.value === ConnectionState.Disconnected;
	});

	function onClick(): void {
		setup.value.disconnect(props.stopTracks ?? true);
	}

	const disconnectButton: UseDisconnectButton = {
		disabled,
		onClick,
	};

	return disconnectButton;
}
