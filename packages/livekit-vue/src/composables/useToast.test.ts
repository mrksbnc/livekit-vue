import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';

import { useToast, type UseToast } from '#/composables/useToast.ts';
import { NoContextDataProvidedError } from '#/context/error.ts';
import { useMaybeToastContext, useProvideToastContext } from '#/context/toast.context.ts';

function mountWithToasts(): UseToast {
	let toast: UseToast | undefined;

	const Consumer = defineComponent({
		setup() {
			toast = useToast();

			return () => h('div');
		},
	});

	const Provider = defineComponent({
		setup() {
			useProvideToastContext();

			return () => h(Consumer);
		},
	});

	mount(Provider);

	if (toast === undefined) {
		throw new Error('The consumer did not mount');
	}

	return toast;
}

describe('useToast', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('adds an info toast that closes after five seconds by default', () => {
		const toast = mountWithToasts();
		const id = toast.addToast('Saved');

		expect(toast.messages.value).toEqual([{ id, message: 'Saved', type: 'info', timeout: 5000 }]);

		vi.advanceTimersByTime(5000);

		expect(toast.messages.value).toEqual([]);
	});

	it('keeps a toast without a timeout until it is removed', () => {
		const toast = mountWithToasts();
		const id = toast.addToast('Offline', 'error', 0);

		vi.advanceTimersByTime(60_000);

		expect(toast.messages.value).toHaveLength(1);
		expect(toast.messages.value[0]?.type).toBe('error');

		toast.removeToast(id);

		expect(toast.messages.value).toEqual([]);
	});

	it('gives each toast its own id, and clears them all', () => {
		const toast = mountWithToasts();
		const first = toast.addToast('One', 'success', 0);
		const second = toast.addToast('Two', 'warning', 0);

		expect(first).not.toBe(second);
		expect(toast.messages.value.map((message) => message.message)).toEqual(['One', 'Two']);

		toast.clearToasts();

		expect(toast.messages.value).toEqual([]);
	});

	it('throws outside a toast provider', () => {
		const Consumer = defineComponent({
			setup() {
				useToast();

				return () => h('div');
			},
		});

		expect(() => mount(Consumer)).toThrow(NoContextDataProvidedError);
	});

	it('returns no context outside a toast provider', () => {
		let context: unknown = 'unset';

		const Consumer = defineComponent({
			setup() {
				context = useMaybeToastContext();

				return () => h('div');
			},
		});

		mount(Consumer);

		expect(context).toBeUndefined();
	});
});
