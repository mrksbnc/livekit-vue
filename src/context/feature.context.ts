import { createInjectionState } from '@vueuse/core';
import { shallowRef, type ShallowRef } from 'vue';

export interface FeatureFlags {
	autoSubscription?: boolean;
}

export type FeatureContext = ShallowRef<FeatureFlags>;

const [useProvideFeatureContext, useFeatureContextRaw] = createInjectionState(
	(initialValue: FeatureFlags): FeatureContext => {
		return shallowRef(initialValue);
	},
);

export { useFeatureContextRaw, useProvideFeatureContext };

export function useMaybeFeatureContext(): FeatureContext | undefined {
	return useFeatureContextRaw();
}
