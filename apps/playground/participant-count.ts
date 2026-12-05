import { useIntervalFn } from '@vueuse/core';
import { ref, type Ref } from 'vue';

const REFRESH_MILLISECONDS = 5000;

function readCount(value: unknown): number | undefined {
	return typeof value === 'object' &&
		value !== null &&
		'count' in value &&
		typeof value.count === 'number'
		? value.count
		: undefined;
}

/**
 * How many participants are in the room of the playground, before this page joins it. The dev
 * server answers with its API key. Without the dev server, the count stays `undefined`.
 */
export function useRoomParticipantCount(): Ref<number | undefined> {
	const count = ref<number | undefined>();
	const path = import.meta.env.VITE_LIVEKIT_PARTICIPANTS_PATH;

	async function refresh(target: string): Promise<void> {
		const response = await fetch(target, { cache: 'no-store' });

		count.value = response.ok ? readCount(await response.json()) : undefined;
	}

	if (path !== undefined) {
		useIntervalFn(
			() => {
				refresh(path).catch(() => {
					count.value = undefined;
				});
			},
			REFRESH_MILLISECONDS,
			{ immediateCallback: true },
		);
	}

	return count;
}
