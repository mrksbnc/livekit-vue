import { createInjectionState } from '@vueuse/core';
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';

import {
	defaultMessages,
	formatMessage,
	splitMessage,
	type LkMessageArguments,
	type LkMessageKey,
	type LkMessages,
	type LkMessageValues,
} from '#/i18n/messages.ts';

export interface MessagesContext {
	/** The texts of this provider, over those of the providers above it. */
	readonly messages: ComputedRef<Partial<LkMessages>>;
	/** The language for dates, times and plurals, as a BCP 47 tag. Without it: that of the browser. */
	readonly locale: ComputedRef<string | undefined>;
}

export interface UseMessages {
	/** The text of a key, with its values. Read it in a template or a computed, and it follows the catalog. */
	readonly t: <Key extends LkMessageKey>(key: Key, ...values: LkMessageArguments<Key>) => string;
	/** The text before and after one value, for a value that has an element of its own. */
	readonly parts: (
		key: LkMessageKey,
		placeholder: string,
		values?: LkMessageValues,
	) => [before: string, after: string];
	readonly locale: ComputedRef<string | undefined>;
}

const [useProvideMessagesContext, useMessagesContextRaw] = createInjectionState(
	(
		messages?: MaybeRefOrGetter<Partial<LkMessages> | undefined>,
		locale?: MaybeRefOrGetter<string | undefined>,
	): MessagesContext => {
		// The context of a provider further up: a provider inside it changes only the keys it has.
		const parent = useMessagesContextRaw();

		const context: MessagesContext = {
			messages: computed<Partial<LkMessages>>(() => {
				return { ...parent?.messages.value, ...toValue(messages) };
			}),
			locale: computed<string | undefined>(() => {
				return toValue(locale) ?? parent?.locale.value;
			}),
		};

		return context;
	},
);

export { useMessagesContextRaw, useProvideMessagesContext };

export function useMaybeMessagesContext(): MessagesContext | undefined {
	return useMessagesContextRaw();
}

/**
 * The texts of the pre-built components. Without a provider, they are the English defaults, so a
 * component works on its own.
 */
export function useMessages(): UseMessages {
	const context = useMaybeMessagesContext();

	function message(key: LkMessageKey): LkMessages[LkMessageKey] {
		return context?.messages.value[key] ?? defaultMessages[key];
	}

	const result: UseMessages = {
		t: (key, ...values) => formatMessage(message(key), values[0]),
		parts: (key, placeholder, values) => splitMessage(message(key), placeholder, values),
		locale: computed<string | undefined>(() => context?.locale.value),
	};

	return result;
}
