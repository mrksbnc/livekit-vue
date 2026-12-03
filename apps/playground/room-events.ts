export interface DemoEmitter {
	(event: 'leave'): void;
	(event: 'error', error: Error): void;
}

export interface DemoRoomEvents {
	readonly onConnected: () => void;
	readonly onDisconnected: () => void;
	readonly onError: (error: Error) => void;
	readonly onEncryptionError: (error: Error) => void;
}

export function useDemoRoomEvents(emits: DemoEmitter): DemoRoomEvents {
	let wasConnected = false;

	function onConnected(): void {
		wasConnected = true;
	}

	function onDisconnected(): void {
		if (wasConnected) {
			emits('leave');
		}
	}

	function onError(error: Error): void {
		emits('error', error);
	}

	/** In a connected room, the error is about one participant, whose tile shows no lock. */
	function onEncryptionError(error: Error): void {
		if (!wasConnected) {
			emits('error', error);
		}
	}

	const events: DemoRoomEvents = { onConnected, onDisconnected, onError, onEncryptionError };

	return events;
}
