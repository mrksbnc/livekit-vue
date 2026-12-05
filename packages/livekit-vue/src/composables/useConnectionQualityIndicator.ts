import { log, setupConnectionQualityIndicator } from '@livekit/components-core';
import { ConnectionQuality, type Participant } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureParticipant } from '#/context/participant.context.ts';

export interface ConnectionQualityIndicatorProps {
	readonly participant?: Participant;
}

export interface UseConnectionQualityIndicator {
	readonly quality: Ref<ConnectionQuality>;
}

export function useConnectionQualityIndicator(
	props: ConnectionQualityIndicatorProps = {},
): UseConnectionQualityIndicator {
	const participant = useEnsureParticipant(() => props.participant);

	const quality = ref<ConnectionQuality>(ConnectionQuality.Unknown);

	const setup = computed<ReturnType<typeof setupConnectionQualityIndicator>>(() => {
		return setupConnectionQualityIndicator(participant.value);
	});

	watchEffect((onCleanup): void => {
		const subscription = setup.value.connectionQualityObserver.subscribe({
			next: (q: ConnectionQuality): void => {
				quality.value = q;
			},
			error: (err: unknown): void => {
				log.error('Connection quality observer error:', err);
			},
		});

		onCleanup((): void => {
			subscription.unsubscribe();
		});
	});

	const connectionQualityIndicator: UseConnectionQualityIndicator = {
		quality,
	};

	return connectionQualityIndicator;
}
