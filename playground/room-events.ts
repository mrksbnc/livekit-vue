export interface DemoEmitter {
	(event: 'leave'): void;
	(event: 'error', error: Error): void;
}

export interface DemoRoomEvents {
	readonly onConnected: () => void;
	readonly onDisconnected: () => void;
	readonly onError: (error: Error) => void;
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

	const events: DemoRoomEvents = { onConnected, onDisconnected, onError };

	return events;
}
