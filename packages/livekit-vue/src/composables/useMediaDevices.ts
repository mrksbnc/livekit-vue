import { createMediaDeviceObserver } from '@livekit/components-core';
import { ref, shallowRef, watchEffect, type Ref } from 'vue';

export interface UseMediaDevicesProps {
	readonly kind: MediaDeviceKind;
	readonly onError?: (e: Error) => void;
	readonly requestPermissions?: boolean;
}

export interface UseMediaDevices {
	readonly devices: Ref<MediaDeviceInfo[]>;
	readonly canSelectAudioOutput: Ref<boolean>;
	readonly requestPermission: (kind: 'audio' | 'video' | 'both') => Promise<boolean>;
}

function stopStream(stream: MediaStream): void {
	for (const track of stream.getTracks()) {
		track.stop();
	}
}

export function useMediaDevices(props: UseMediaDevicesProps): UseMediaDevices {
	const { kind, onError, requestPermissions = false } = props;

	const devices = shallowRef<MediaDeviceInfo[]>([]);

	const canSelectAudioOutput = ref<boolean>('setSinkId' in HTMLAudioElement.prototype);

	function handleError(error: unknown): void {
		onError?.(error instanceof Error ? error : new Error(String(error)));
	}

	async function requestPermission(permissionKind: 'audio' | 'video' | 'both'): Promise<boolean> {
		try {
			const constraints: MediaStreamConstraints = {
				audio: permissionKind === 'audio' || permissionKind === 'both',
				video: permissionKind === 'video' || permissionKind === 'both',
			};

			const stream = await navigator.mediaDevices.getUserMedia(constraints);
			stopStream(stream);

			return true;
		} catch (error) {
			handleError(error);

			return false;
		}
	}

	// The observer lists the devices again on each `devicechange` of the browser, and passes a
	// list that fails to `onError`.
	watchEffect((onCleanup) => {
		const subscription = createMediaDeviceObserver(kind, onError, requestPermissions).subscribe({
			next: (deviceList: MediaDeviceInfo[]) => {
				devices.value = deviceList;
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseMediaDevices = {
		devices,
		canSelectAudioOutput,
		requestPermission,
	};

	return result;
}
