import E2EEWorker from 'livekit-client/e2ee-worker?worker';

import type { RoomEncryptionOptions } from '@mrksbnc/livekit-vue';

export function createEncryption(key: string): RoomEncryptionOptions {
	return { key, worker: () => new E2EEWorker() };
}
