import { createInjectionState } from '@vueuse/core';
import { shallowRef, type ShallowRef } from 'vue';

import type { UseSession } from '#/composables/useSession.ts';

import { NoContextDataProvidedError } from './error.ts';

export type SessionContext = ShallowRef<UseSession>;

const [useProvideSessionContext, useSessionContextRaw] = createInjectionState(
	(initialValue: UseSession): SessionContext => {
		return shallowRef(initialValue);
	},
);

export { useProvideSessionContext, useSessionContextRaw };

export function useMaybeSessionContext(): SessionContext | undefined {
	return useSessionContextRaw();
}

export function useSessionContext(): SessionContext {
	const context = useMaybeSessionContext();

	if (context === undefined) {
		throw new NoContextDataProvidedError(
			'Please wrap the component in a `SessionProvider`, or pass the session explicitly',
		);
	}

	return context;
}

export function useEnsureSession(session?: UseSession): SessionContext {
	if (session !== undefined) {
		return shallowRef(session);
	}

	return useSessionContext();
}
