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

/** The id of the device that a track runs on after `requested` was selected for it. */
async function deviceOf(
	track: LocalAudioTrack | LocalVideoTrack,
	requested: string,
): Promise<string> {
	// The default device keeps the id `default` where the browser lists such a device, as Chrome
	// does for microphones.
	if (requested === 'default' && track.mediaStreamTrack.label.startsWith('Default')) {
		return requested;
	}

	return (await track.getDeviceId(false)) ?? requested;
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
		const track = props.track;

		// A track that runs on the device already is left as it is. A switch captures the device
		// again, which interrupts the track, and the browser can answer with another device when
		// the device is only a preference.
		if (track === undefined || (await track.getDeviceId(false)) !== deviceId) {
			await deviceSelector.value.setActiveMediaDevice(deviceId, options);
		}

		// The selector switches the device of a track that it has, and reports only the active
		// device of the room. A track outside a room, such as a preview track, does not change the
		// device of a room, so its device is read here.
		if (track !== undefined) {
			activeDeviceId.value = await deviceOf(track, deviceId);
		}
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
