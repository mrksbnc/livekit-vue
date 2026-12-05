import {
	createMediaDeviceObserver,
	log,
	setupDeviceSelector,
	type SetMediaDeviceOptions,
} from '@livekit/components-core';
import { Room, type LocalAudioTrack, type LocalVideoTrack } from 'livekit-client';
import { computed, ref, shallowRef, watchEffect, type Ref } from 'vue';

import { useMaybeRoomContext } from '#/context/index.ts';

export interface UseMediaDeviceSelectProps {
	readonly kind: MediaDeviceKind;
	readonly room?: Room;
	readonly track?: LocalAudioTrack | LocalVideoTrack;
	readonly requestPermissions?: boolean;
	readonly onError?: (e: Error) => void;
}

export interface UseMediaDeviceSelect {
	readonly devices: Ref<MediaDeviceInfo[]>;
	readonly activeDeviceId: Ref<string | undefined>;
	readonly setActiveMediaDevice: (
		deviceId: string,
		options?: SetMediaDeviceOptions,
	) => Promise<void>;
}

export function useMediaDeviceSelect(props: UseMediaDeviceSelectProps): UseMediaDeviceSelect {
	const { kind } = props;
	const roomContext = useMaybeRoomContext();

	const devices = shallowRef<MediaDeviceInfo[]>([]);

	const room = computed<Room>(() => {
		return props.room ?? roomContext?.value ?? new Room();
	});

	const activeDeviceId = ref<string | undefined>(room.value.getActiveDevice(kind) ?? 'default');

	const deviceSelector = computed<ReturnType<typeof setupDeviceSelector>>(() => {
		return setupDeviceSelector(kind, room.value, props.track);
	});

	function onError(error: Error): void {
		props.onError?.(error);
	}

	async function setActiveMediaDevice(
		deviceId: string,
		options?: SetMediaDeviceOptions,
	): Promise<void> {
		await deviceSelector.value.setActiveMediaDevice(deviceId, options);
	}

	// The observer lists the devices again on each `devicechange` of the browser, and passes a
	// list that fails to `onError`.
	watchEffect((onCleanup) => {
		const subscription = createMediaDeviceObserver(
			kind,
			onError,
			props.requestPermissions,
		).subscribe({
			next: (deviceList: MediaDeviceInfo[]) => {
				devices.value = deviceList;
			},
			error: (error: unknown) => {
				log.error('Error in media device observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	watchEffect((onCleanup) => {
		const subscription = deviceSelector.value.activeDeviceObservable.subscribe({
			next: (deviceId) => {
				if (deviceId !== '') {
					activeDeviceId.value = deviceId;
				}
			},
			error: (error: unknown) => {
				log.error('Error in media device observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseMediaDeviceSelect = {
		devices,
		activeDeviceId,
		setActiveMediaDevice,
	};

	return result;
}
