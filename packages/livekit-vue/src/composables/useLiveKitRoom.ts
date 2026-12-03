import { log } from '@livekit/components-core';
import {
	MediaDeviceFailure,
	ParticipantEvent,
	Room,
	RoomEvent,
	type AudioCaptureOptions,
	type AudioOutputOptions,
	type DisconnectReason,
	type ScreenShareCaptureOptions,
	type TrackPublication,
	type VideoCaptureOptions,
} from 'livekit-client';
import {
	getCurrentInstance,
	onBeforeUnmount,
	ref,
	shallowRef,
	watch,
	watchEffect,
	type Ref,
	type ShallowRef,
} from 'vue';

import { getAudioOutputState } from '@/composables/useAudioOutput';
import { useMaybeRoomContext } from '@/context/room.context';
import type { LiveKitRoomProps } from '@/types/livekit-room.types';
import {
	loadRememberedMediaState,
	rememberMediaState,
	type RememberedMediaState,
} from '@/utils/media-choices.utils';
import { roomOptionsStringifyReplacer } from '@/utils/room.utils';

export type RoomConnectionState =
	(typeof ROOM_CONNECTION_STATE)[keyof typeof ROOM_CONNECTION_STATE];

export interface UseLiveKitRoom {
	readonly room: ShallowRef<Room | undefined>;
	readonly connectionState: Ref<RoomConnectionState>;
}

interface EffectState {
	canceled: boolean;
}

export const ROOM_CONNECTION_STATE = {
	DISCONNECTED: 'disconnected',
	CONNECTING: 'connecting',
	CONNECTED: 'connected',
	FAILED: 'failed',
} as const;

function toError(error: unknown): Error {
	return error instanceof Error ? error : new Error(String(error));
}

function captureOptions<
	T extends AudioCaptureOptions | VideoCaptureOptions | ScreenShareCaptureOptions,
>(value: T | boolean): T | undefined {
	return typeof value === 'boolean' ? undefined : value;
}

function outputDeviceId(output: AudioOutputOptions | boolean | undefined): string | undefined {
	return typeof output === 'object' && isNonEmpty(output.deviceId) ? output.deviceId : undefined;
}

const NOTHING_REMEMBERED: RememberedMediaState = { audioEnabled: true, videoEnabled: true };

function shouldPersist(props: LiveKitRoomProps): boolean {
	return props.persistUserChoices !== false;
}

function isNonEmpty(value: string | undefined): value is string {
	return value !== undefined && value !== '';
}

async function simulate(room: Room, count: number): Promise<void> {
	await room.simulateParticipants({
		participants: { count },
		publish: { audio: true, useRealTracks: true },
	});
}

export function useLiveKitRoom(props: LiveKitRoomProps): UseLiveKitRoom {
	const contextRoom = useMaybeRoomContext();

	const connectionState = ref<RoomConnectionState>(ROOM_CONNECTION_STATE.DISCONNECTED);
	const room = shallowRef<Room | undefined>(undefined);
	const shouldConnect = ref<boolean>(false);

	watch(
		[() => props.room, () => JSON.stringify(props.options ?? {}, roomOptionsStringifyReplacer)],
		() => {
			room.value = props.room ?? contextRoom?.value ?? new Room(props.options);
		},
		{ immediate: true },
	);

	if (props.options !== undefined && (props.room !== undefined || contextRoom !== undefined)) {
		log.warn(
			'useLiveKitRoom: options are ignored for a room created outside. Set them when you create the room.',
		);
	}

	function handleMediaDeviceError(e: Error): void {
		props.onMediaDeviceFailure?.(MediaDeviceFailure.getFailure(e));
	}

	function handleEncryptionError(e: Error): void {
		props.onEncryptionError?.(e);
	}

	function handleLocalMediaChange(publication: TrackPublication): void {
		if (shouldPersist(props)) {
			rememberMediaState(publication);
		}
	}

	function handleDisconnected(reason?: DisconnectReason): void {
		connectionState.value = ROOM_CONNECTION_STATE.DISCONNECTED;
		props.onDisconnected?.(reason);
	}

	function handleConnected(): void {
		connectionState.value = ROOM_CONNECTION_STATE.CONNECTED;
		props.onConnected?.();
	}

	function setupEventHandlers(r: Room): () => void {
		function onSignalConnected(): void {
			const localP = r.localParticipant;
			const audio = props.audio ?? false;
			const video = props.video ?? false;
			const screen = props.screen ?? false;
			const remembered = shouldPersist(props) ? loadRememberedMediaState() : NOTHING_REMEMBERED;

			Promise.all([
				localP.setMicrophoneEnabled(
					audio !== false && remembered.audioEnabled,
					captureOptions(audio),
				),
				localP.setCameraEnabled(video !== false && remembered.videoEnabled, captureOptions(video)),
				localP.setScreenShareEnabled(screen !== false, captureOptions(screen)),
			]).catch((e: unknown) => {
				log.warn(e);
				props.onError?.(toError(e));
			});
		}

		r.localParticipant
			.on(ParticipantEvent.LocalTrackPublished, handleLocalMediaChange)
			.on(ParticipantEvent.TrackMuted, handleLocalMediaChange)
			.on(ParticipantEvent.TrackUnmuted, handleLocalMediaChange);

		r.on(RoomEvent.SignalConnected, onSignalConnected)
			.on(RoomEvent.MediaDevicesError, handleMediaDeviceError)
			.on(RoomEvent.EncryptionError, handleEncryptionError)
			.on(RoomEvent.Disconnected, handleDisconnected)
			.on(RoomEvent.Connected, handleConnected);

		return (): void => {
			r.localParticipant
				.off(ParticipantEvent.LocalTrackPublished, handleLocalMediaChange)
				.off(ParticipantEvent.TrackMuted, handleLocalMediaChange)
				.off(ParticipantEvent.TrackUnmuted, handleLocalMediaChange);
			r.off(RoomEvent.SignalConnected, onSignalConnected)
				.off(RoomEvent.MediaDevicesError, handleMediaDeviceError)
				.off(RoomEvent.EncryptionError, handleEncryptionError)
				.off(RoomEvent.Disconnected, handleDisconnected)
				.off(RoomEvent.Connected, handleConnected);
		};
	}

	function disconnectRoom(currentRoom: Room, effectState: EffectState): void {
		shouldConnect.value = false;

		currentRoom
			.disconnect()
			.catch(() => undefined)
			.finally(() => {
				if (!effectState.canceled) {
					connectionState.value = ROOM_CONNECTION_STATE.DISCONNECTED;
				}
			});
	}

	function connectRoom(currentRoom: Room, effectState: EffectState): void {
		const token = props.token;
		const serverUrl = props.serverUrl;

		if (!isNonEmpty(token)) {
			connectionState.value = ROOM_CONNECTION_STATE.DISCONNECTED;

			return;
		}

		if (!isNonEmpty(serverUrl)) {
			connectionState.value = ROOM_CONNECTION_STATE.FAILED;
			props.onError?.(new Error('no livekit url provided'));

			return;
		}

		shouldConnect.value = true;
		connectionState.value = ROOM_CONNECTION_STATE.CONNECTING;

		currentRoom.connect(serverUrl, token, props.connectOptions).then(
			() => {
				if (!effectState.canceled && shouldConnect.value) {
					connectionState.value = ROOM_CONNECTION_STATE.CONNECTED;
				}
			},
			(e: unknown) => {
				if (!effectState.canceled && shouldConnect.value) {
					log.warn('Connection error:', e);
					connectionState.value = ROOM_CONNECTION_STATE.FAILED;
					props.onError?.(toError(e));
				}
			},
		);
	}

	watchEffect((onCleanup) => {
		if (room.value === undefined) {
			return;
		}

		onCleanup(setupEventHandlers(room.value));
	});

	watch(
		[() => room.value, () => props.audioOutput !== false] as const,
		([currentRoom, enabled]) => {
			if (currentRoom !== undefined && props.audioOutput !== undefined) {
				getAudioOutputState(currentRoom).value = enabled;
			}
		},
		{ immediate: true },
	);

	watch(
		[() => room.value, () => outputDeviceId(props.audioOutput)] as const,
		([currentRoom, deviceId]) => {
			if (currentRoom === undefined || deviceId === undefined) {
				return;
			}

			currentRoom.switchActiveDevice('audiooutput', deviceId).catch((e: unknown) => {
				log.warn('Failed to switch the audio output:', e);
			});
		},
		{ immediate: true },
	);

	watch(
		[
			() => room.value,
			() => props.simulateParticipants ?? 0,
			() => props.connect !== false,
			() => props.token,
			() => props.serverUrl,
			() => JSON.stringify(props.connectOptions ?? {}),
		] as const,
		([currentRoom, simulateCount, connect], _previous, onCleanup) => {
			if (currentRoom === undefined) {
				return;
			}

			const effectState: EffectState = { canceled: false };

			if (simulateCount > 0) {
				simulate(currentRoom, simulateCount).catch((error: unknown) => {
					log.error('Failed to simulate participants:', error);
				});

				return;
			}

			if (!connect) {
				disconnectRoom(currentRoom, effectState);

				onCleanup(() => {
					effectState.canceled = true;
				});

				return;
			}

			connectRoom(currentRoom, effectState);

			onCleanup(() => {
				effectState.canceled = true;

				if (shouldConnect.value) {
					shouldConnect.value = false;
					currentRoom.disconnect().catch(() => undefined);
				}
			});
		},
		{ immediate: true },
	);

	if (getCurrentInstance() !== null) {
		onBeforeUnmount(() => {
			room.value?.disconnect().catch((e: unknown) => {
				log.warn('Error during disconnection:', e);
			});
		});
	}

	const liveKitRoom: UseLiveKitRoom = {
		room,
		connectionState,
	};

	return liveKitRoom;
}
