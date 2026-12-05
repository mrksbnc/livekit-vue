import { createInjectionState } from '@vueuse/core';
import type { Participant } from 'livekit-client';
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';

/**
 * Decides whether an avatar loads a picture that is in the attributes or the metadata of a
 * participant. Return `true` only for a URL that your app trusts, such as one on your own host.
 */
export type AvatarUrlFilter = (url: string, participant: Participant | undefined) => boolean;

export interface AvatarOptions {
	/** The check for every avatar below the provider. A component with a check of its own keeps it. */
	readonly allowUrl?: AvatarUrlFilter;
}

export type AvatarContext = ComputedRef<AvatarOptions>;

const [useProvideAvatarContext, useAvatarContextRaw] = createInjectionState(
	(options: MaybeRefOrGetter<AvatarOptions>): AvatarContext => {
		return computed<AvatarOptions>(() => toValue(options));
	},
);

export { useAvatarContextRaw, useProvideAvatarContext };

export function useMaybeAvatarContext(): AvatarContext | undefined {
	return useAvatarContextRaw();
}
