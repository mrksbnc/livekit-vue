import { useObservableState } from '@/internal';
import { BehaviorSubject, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';

describe('useObservableState', () => {
  it('starts with the initial value and follows emissions', () => {
    const subject = new Subject<number>();
    const scope = effectScope();
    const state = scope.run(() => useObservableState(subject, 0))!;

    expect(state.value).toBe(0);
    subject.next(1);
    expect(state.value).toBe(1);
    scope.stop();
  });

  it('unsubscribes when the scope is disposed', () => {
    const subject = new Subject<number>();
    const scope = effectScope();
    const state = scope.run(() => useObservableState(subject, 0))!;

    expect(subject.observed).toBe(true);
    scope.stop();
    expect(subject.observed).toBe(false);
    subject.next(5);
    expect(state.value).toBe(0);
  });

  it('switches to a new observable and resets to the initial value', async () => {
    const first = new BehaviorSubject('a');
    const second = new Subject<string>();
    const source = shallowRef<Subject<string>>(first);
    const scope = effectScope();
    const state = scope.run(() => useObservableState(source, 'initial'))!;

    expect(state.value).toBe('a');
    source.value = second;
    await nextTick();
    expect(first.observed).toBe(false);
    expect(state.value).toBe('initial');
    second.next('b');
    expect(state.value).toBe('b');
    scope.stop();
  });

  it('keeps the last value when told not to reset', async () => {
    const first = new BehaviorSubject('a');
    const source = shallowRef<Subject<string> | undefined>(first);
    const scope = effectScope();
    const state = scope.run(() => useObservableState(source, 'initial', false))!;

    source.value = undefined;
    await nextTick();
    expect(state.value).toBe('a');
    scope.stop();
  });
});
