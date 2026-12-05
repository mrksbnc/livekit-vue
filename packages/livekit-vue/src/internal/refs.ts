import { isRef, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { NoContextDataProvidedError } from '#/context/error.ts';

export function isBrowser(): boolean {
	return typeof window !== 'undefined' && typeof document !== 'undefined';
}

/**
 * Reads a value from a prop, or else from a context. With a getter or a ref as the source, the
 * result follows the prop: a component that gets another participant or track shows the state of
 * the new one. A plain value is read once.
 */
export function usePropOrContext<T>(
	source: MaybeRefOrGetter<T | undefined>,
	context: ShallowRef<T> | undefined,
	message: string,
): ShallowRef<T> {
	function read(): T {
		const value = toValue(source) ?? context?.value;

		if (value === undefined) {
			throw new NoContextDataProvidedError(message);
		}

		return value;
	}

	const resolved = shallowRef<T>(read());

	if (isRef(source) || typeof source === 'function') {
		watch(
			read,
			(value) => {
				resolved.value = value;
			},
			{ flush: 'sync' },
		);
	}

	return resolved;
}
