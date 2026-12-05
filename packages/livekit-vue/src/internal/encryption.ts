import {
	ExternalE2EEKeyProvider,
	Room,
	type BaseKeyProvider,
	type RoomOptions,
} from 'livekit-client';
import { toRaw } from 'vue';

import type { RoomEncryptionOptions } from '#/types/encryption.types.ts';

export type SharedKey = string | ArrayBuffer;

export interface EncryptedRoom {
	readonly room: Room;
	/** Resolves after the key is set and the encryption is on. The room must not connect before. */
	readonly ready: Promise<void>;
	readonly setKey: (key: SharedKey) => Promise<void>;
}

export function isSharedKey(key: unknown): key is SharedKey {
	return typeof key === 'string' || key instanceof ArrayBuffer;
}

export function isEmptyKey(key: SharedKey): boolean {
	return typeof key === 'string' ? key === '' : key.byteLength === 0;
}

function newRoom(keyProvider: BaseKeyProvider, worker: Worker, options?: RoomOptions): Room {
	try {
		return new Room({
			...options,
			// With `e2ee` set, livekit-client leaves the data channels unencrypted.
			// oxlint-disable-next-line typescript/no-deprecated
			e2ee: undefined,
			encryption: { keyProvider, worker },
		});
	} catch (error: unknown) {
		worker.terminate();

		throw error;
	}
}

export function createEncryptedRoom(
	{ key, worker }: RoomEncryptionOptions,
	options?: RoomOptions,
): EncryptedRoom {
	const keyProvider = isSharedKey(key) ? new ExternalE2EEKeyProvider() : toRaw(key);
	const room = newRoom(keyProvider, worker(), options);

	async function setKey(nextKey: SharedKey): Promise<void> {
		if (isEmptyKey(nextKey)) {
			throw new Error('The encryption key is empty.');
		}

		if (keyProvider instanceof ExternalE2EEKeyProvider) {
			await keyProvider.setKey(nextKey);
		}
	}

	async function prepare(): Promise<void> {
		if (isSharedKey(key)) {
			await setKey(key);
		}

		await room.setE2EEEnabled(true);
	}

	const ready = prepare();

	// The caller handles a failure when it connects, which can be later or never.
	ready.catch(() => undefined);

	const encryptedRoom: EncryptedRoom = {
		room,
		ready,
		setKey,
	};

	return encryptedRoom;
}
