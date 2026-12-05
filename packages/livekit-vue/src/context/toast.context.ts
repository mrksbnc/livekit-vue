import { createInjectionState } from '@vueuse/core';
import { ref, type Ref } from 'vue';

import { NoContextDataProvidedError } from './error.ts';

export interface ToastMessage {
	readonly id: string;
	readonly message: string;
	readonly type: 'info' | 'success' | 'warning' | 'error';
	readonly timeout?: number;
}

export interface ToastContext {
	readonly messages: Ref<ToastMessage[]>;
	readonly add: (message: Omit<ToastMessage, 'id'>) => string;
	readonly remove: (id: string) => void;
	readonly clear: () => void;
}

function createToastContext(): ToastContext {
	const messages = ref<ToastMessage[]>([]);

	function remove(id: string): void {
		messages.value = messages.value.filter((message) => message.id !== id);
	}

	function add(message: Omit<ToastMessage, 'id'>): string {
		const id = crypto.randomUUID();

		messages.value = [...messages.value, { ...message, id }];

		if (message.timeout !== undefined && message.timeout > 0) {
			setTimeout(() => {
				remove(id);
			}, message.timeout);
		}

		return id;
	}

	function clear(): void {
		messages.value = [];
	}

	const context: ToastContext = {
		messages,
		add,
		remove,
		clear,
	};

	return context;
}

const [useProvideToastContext, useToastContextRaw] = createInjectionState(createToastContext);

export { useProvideToastContext, useToastContextRaw };

export function useMaybeToastContext(): ToastContext | undefined {
	return useToastContextRaw();
}

export function useToastContext(): ToastContext {
	const context = useMaybeToastContext();

	if (context === undefined) {
		throw new NoContextDataProvidedError(
			'Please call `useProvideToastContext` on the appropriate parent component',
		);
	}

	return context;
}
