import { log } from '@livekit/components-core';
import {
	ConnectionError,
	ConnectionErrorReason,
	DisconnectReason,
	MediaDeviceFailure,
	ParticipantEvent,
	Room,
	RoomEvent,
	type AudioCaptureOptions,
	type AudioOutputOptions,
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

import { getAudioOutputState } from '#/composables/useAudioOutput.ts';
import { getVideoQuality } from '#/composables/useVideoQuality.ts';
import { useMaybeRoomContext } from '#/context/room.context.ts';
import {
	createEncryptedRoom,
	isBrowser,
	isEmptyKey,
	isSharedKey,
	type EncryptedRoom,
} from '#/internal/index.ts';
import type { RoomEncryptionOptions } from '#/types/encryption.types.ts';
import type { LiveKitRoomProps } from '#/types/livekit-room.types.ts';
import {
	loadRememberedMediaState,
	rememberMediaState,
	type RememberedMediaState,
} from '#/utils/media-choices.utils.ts';
import { getTokenSession, roomOptionsStringifyReplacer } from '#/utils/room.utils.ts';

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

/** A change of the result needs a new room. A new shared key does not. */
function encryptionIdentity(encryption: RoomEncryptionOptions | undefined): unknown {
	if (encryption === undefined || !isSharedKey(encryption.key)) {
		return encryption?.key;
	}

	return isEmptyKey(encryption.key) ? 'empty-key' : 'shared-key';
}

/** A connect that a disconnect of the app ended. It did not fail. */
function isCancelled(error: unknown): boolean {
	return error instanceof ConnectionError && error.reason === ConnectionErrorReason.Cancelled;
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
	/** Counts the tokens that connect again. The watcher that connects reads it. */
	const tokenRetries = shallowRef(0);

	/**
	 * Whether a new token for the same room and participant connects again. It does after a
	 * connection that failed, or that the server or the network ended. It does not while a
	 * connection is live, and not after the app disconnected the room.
	 */
	let connectsWithNewToken = false;
	let encryptedRoom: EncryptedRoom | undefined;

	function disposeEncryptedRoom(): void {
		encryptedRoom?.room.dispose().catch((e: unknown) => {
			log.warn('Error while disposing the encrypted room:', e);
		});
		encryptedRoom = undefined;
	}

	function createRoom(): Room | undefined {
		if (props.encryption === undefined || !isBrowser()) {
			return new Room(props.options);
		}

		try {
			encryptedRoom = createEncryptedRoom(props.encryption, props.options);

			return encryptedRoom.room;
		} catch (e: unknown) {
			log.warn('Encryption error:', e);
			connectionState.value = ROOM_CONNECTION_STATE.FAILED;
			props.onEncryptionError?.(toError(e));

			return undefined;
		}
	}

	watch(
		[
			() => props.room,
			() => JSON.stringify(props.options ?? {}, roomOptionsStringifyReplacer),
			() => encryptionIdentity(props.encryption),
		],
		() => {
			disposeEncryptedRoom();
			room.value = props.room ?? contextRoom?.value ?? createRoom();
		},
		{ immediate: true },
	);

	watch(
		() => props.encryption?.key,
		(key) => {
			if (isSharedKey(key) && !isEmptyKey(key)) {
				encryptedRoom?.setKey(key).catch((e: unknown) => {
					props.onEncryptionError?.(toError(e));
				});
			}
		},
	);

	if (props.room !== undefined || contextRoom?.value !== undefined) {
		if (props.options !== undefined) {
			log.warn(
				'useLiveKitRoom: options are ignored for a room created outside. Set them when you create the room.',
			);
		}

		if (props.encryption !== undefined) {
			log.warn(
				'useLiveKitRoom: encryption is ignored for a room created outside. Set it when you create the room.',
			);
		}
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
		connectsWithNewToken = reason !== DisconnectReason.CLIENT_INITIATED;
		props.onDisconnected?.(reason);
	}

	function handleConnected(): void {
		connectionState.value = ROOM_CONNECTION_STATE.CONNECTED;
		connectsWithNewToken = false;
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

		function isCurrent(): boolean {
			return !effectState.canceled && shouldConnect.value;
		}

		function connect(url: string, participantToken: string): void {
			currentRoom.connect(url, participantToken, props.connectOptions).then(
				() => {
					if (isCurrent()) {
						connectionState.value = ROOM_CONNECTION_STATE.CONNECTED;
					}
				},
				(e: unknown) => {
					if (isCurrent()) {
						log.warn('Connection error:', e);
						connectionState.value = ROOM_CONNECTION_STATE.FAILED;
						connectsWithNewToken = !isCancelled(e);
						props.onError?.(toError(e));
					}
				},
			);
		}

		if (encryptedRoom?.room !== currentRoom) {
			connect(serverUrl, token);

			return;
		}

		encryptedRoom.ready.then(
			() => {
				if (isCurrent()) {
					connect(serverUrl, token);
				}
			},
			(e: unknown) => {
				if (isCurrent()) {
					log.warn('Encryption error:', e);
					connectionState.value = ROOM_CONNECTION_STATE.FAILED;
					connectsWithNewToken = true;
					props.onEncryptionError?.(toError(e));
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

	// The resolution is set before the room connects, so that the camera starts with it.
	watch(
		[() => room.value, () => props.videoQuality?.send] as const,
		([currentRoom, resolution]) => {
			if (currentRoom === undefined || resolution === undefined) {
				return;
			}

			getVideoQuality(currentRoom)
				.setSendResolution(resolution)
				.catch((e: unknown) => {
					log.warn('Failed to set the send resolution:', e);
					props.onError?.(toError(e));
				});
		},
		{ immediate: true },
	);

	watch(
		[() => room.value, () => props.videoQuality?.receive] as const,
		([currentRoom, quality]) => {
			if (currentRoom !== undefined && quality !== undefined) {
				getVideoQuality(currentRoom).setReceiveQuality(quality);
			}
		},
		{ immediate: true },
	);

	watch(
		() => props.token,
		() => {
			if (shouldConnect.value && connectsWithNewToken) {
				tokenRetries.value += 1;
			}
		},
	);

	watch(
		[
			() => room.value,
			() => props.simulateParticipants ?? 0,
			() => props.connect !== false,
			// Not the token itself: a new token for the same room and participant keeps a live
			// connection. Such a token connects again only when it counts as a retry.
			() => getTokenSession(props.token),
			() => tokenRetries.value,
			() => props.serverUrl,
			() => JSON.stringify(props.connectOptions ?? {}),
		] as const,
		([currentRoom, simulateCount, connect], _previous, onCleanup) => {
			connectsWithNewToken = false;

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
			if (encryptedRoom !== undefined) {
				disposeEncryptedRoom();

				return;
			}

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
