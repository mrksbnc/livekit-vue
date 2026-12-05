import type { Observable } from 'rxjs';
import {
	getCurrentScope,
	onScopeDispose,
	shallowReadonly,
	shallowRef,
	toValue,
	watch,
	type MaybeRefOrGetter,
	type ShallowRef,
} from 'vue';

import { isBrowser } from './refs.ts';

export function useObservableState<T>(
	source: MaybeRefOrGetter<Observable<T> | undefined>,
	startWith: T,
	resetWhenObservableChanges = true,
): Readonly<ShallowRef<T>> {
	const state = shallowRef<T>(startWith);

	if (!isBrowser()) {
		return shallowReadonly(state);
	}

	const stop = watch(
		() => toValue(source),
		(observable, _previous, onCleanup) => {
			if (resetWhenObservableChanges) {
				state.value = startWith;
			}

			if (observable === undefined) {
				return;
			}

			const subscription = observable.subscribe((value) => {
				state.value = value;
			});

			onCleanup(() => {
				subscription.unsubscribe();
			});
		},
		{ immediate: true },
	);

	if (getCurrentScope() !== undefined) {
		onScopeDispose(stop);
	}

	return shallowReadonly(state);
}
