import { createInjectionState } from '@vueuse/core';
import { shallowRef, type ShallowRef } from 'vue';

/** Features a layout turns on for the tiles inside it. */
export type FeatureFlags = {
  /** Tiles subscribe to a remote video track only while it is on screen. */
  autoSubscription?: boolean;
};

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
