import type { BaseKeyProvider } from 'livekit-client';

export interface RoomEncryptionOptions {
	/** The shared key of all participants, as a passphrase or random bytes, or a key provider. */
	readonly key: string | ArrayBuffer | BaseKeyProvider;
	/** Creates the `livekit-client/e2ee-worker` worker. Each new room calls it once. */
	readonly worker: () => Worker;
}
