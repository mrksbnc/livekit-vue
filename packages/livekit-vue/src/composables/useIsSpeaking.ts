import { createIsSpeakingObserver, log } from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { computed, ref, watchEffect, type Ref } from 'vue';

import { useEnsureParticipant } from '#/context/participant.context.ts';

export interface UseIsSpeaking {
	readonly isSpeaking: Ref<boolean>;
}

export interface UseIsSpeakingProps {
	readonly participant: Participant;
}

export function useIsSpeaking(props: UseIsSpeakingProps): UseIsSpeaking {
	const p = useEnsureParticipant(() => props.participant);

	const isSpeaking = ref<boolean>(p.value.isSpeaking);

	const observable = computed<ReturnType<typeof createIsSpeakingObserver>>(() => {
		return createIsSpeakingObserver(p.value);
	});

	watchEffect((onCleanup): void => {
		// The observer has no first value, so a new participant starts from its own state.
		isSpeaking.value = p.value.isSpeaking;

		const subscription = observable.value.subscribe({
			next: (speaking: boolean): void => {
				isSpeaking.value = speaking;
			},
			error: (err: unknown): void => {
				log.error('Speaking state observer error:', err);
			},
		});

		onCleanup((): void => {
			subscription.unsubscribe();
		});
	});

	const speaking: UseIsSpeaking = {
		isSpeaking,
	};

	return speaking;
}
