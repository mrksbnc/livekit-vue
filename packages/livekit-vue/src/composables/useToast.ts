import { computed, type ComputedRef } from 'vue';

import { useToastContext, type ToastMessage } from '#/context/toast.context.ts';

export interface UseToast {
	readonly messages: ComputedRef<ToastMessage[]>;
	readonly addToast: (message: string, type?: ToastMessage['type'], timeout?: number) => string;
	readonly removeToast: (id: string) => void;
	readonly clearToasts: () => void;
}

const DEFAULT_TOAST_TIMEOUT_MS = 5000;

export function useToast(): UseToast {
	const toastContext = useToastContext();

	const messages = computed<ToastMessage[]>(() => {
		return toastContext.messages.value;
	});

	function addToast(
		message: string,
		type: ToastMessage['type'] = 'info',
		timeout: number = DEFAULT_TOAST_TIMEOUT_MS,
	): string {
		return toastContext.add({
			message,
			type,
			timeout,
		});
	}

	function removeToast(id: string): void {
		toastContext.remove(id);
	}

	function clearToasts(): void {
		toastContext.clear();
	}

	const result: UseToast = {
		messages,
		addToast,
		removeToast,
		clearToasts,
	};

	return result;
}
