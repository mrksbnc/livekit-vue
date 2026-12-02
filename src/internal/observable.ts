import type { Observable } from 'rxjs';
import {
  getCurrentScope,
  onScopeDispose,
  readonly,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';
import { isBrowser } from './refs';

/**
 * Bridges an RxJS observable into a shallow ref.
 *
 * It subscribes to the observable that `source` resolves to, and subscribes again when `source`
 * resolves to another observable. The subscription ends when that happens, and when the effect
 * scope of the caller is disposed. Pass a getter, such as `() => mutedObserver(trackRef.value)`,
 * so a new observable is created only when its inputs change.
 *
 * @param source - The observable, or a ref or getter that resolves to it.
 * @param startWith - The value until the observable emits, and during server-side rendering.
 * @param resetWhenObservableChanges - Whether to return to `startWith` when `source` changes.
 * @internal
 */
export function useObservableState<T>(
  source: MaybeRefOrGetter<Observable<T> | undefined>,
  startWith: T,
  resetWhenObservableChanges = true,
): Readonly<ShallowRef<T>> {
  const state = shallowRef<T>(startWith) as ShallowRef<T>;

  if (!isBrowser()) {
    return readonly(state) as Readonly<ShallowRef<T>>;
  }

  const stop = watch(
    () => toValue(source),
    (observable, _previous, onCleanup) => {
      if (resetWhenObservableChanges) {
        state.value = startWith;
      }

      if (!observable) {
        return;
      }

      const subscription = observable.subscribe((value) => {
        state.value = value;
      });

      onCleanup(() => subscription.unsubscribe());
    },
    { immediate: true },
  );

  if (getCurrentScope()) {
    onScopeDispose(stop);
  }

  return readonly(state) as Readonly<ShallowRef<T>>;
}
