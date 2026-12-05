import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import { MessagesProvider } from '#/components/index.ts';
import { useMessages } from '#/context/messages.context.ts';
import {
	defaultMessages,
	formatMessage,
	splitMessage,
	type LkMessages,
	type LkMessageValues,
} from '#/i18n/messages.ts';

const Texts = defineComponent({
	setup() {
		const { t, locale } = useMessages();

		return () =>
			h('p', { lang: locale.value }, [
				t('chat.title'),
				' | ',
				t('control.leave'),
				' | ',
				t('participants.other', { count: 3 }),
			]);
	},
});

function countInGerman({ count }: LkMessageValues): string {
	return count === 1 ? 'eins' : `viele (${count})`;
}

describe('formatMessage', () => {
	it('puts the values in the placeholders', () => {
		expect(formatMessage('{kind}: {name}', { kind: 'Camera', name: 'FaceTime HD' })).toBe(
			'Camera: FaceTime HD',
		);
	});

	it('keeps a placeholder that has no value', () => {
		expect(formatMessage('{count} of {total}', { count: 2 })).toBe('2 of {total}');
	});

	it('calls a function with the values', () => {
		expect(formatMessage(countInGerman, { count: 1 })).toBe('eins');
		expect(formatMessage(countInGerman, { count: 4 })).toBe('viele (4)');
	});
});

describe('splitMessage', () => {
	it('gives the text before and after a value, in the order of the language', () => {
		expect(splitMessage("{name}'s screen", 'name')).toEqual(['', "'s screen"]);
		expect(splitMessage('Bildschirm von {name}', 'name')).toEqual(['Bildschirm von ', '']);
		expect(splitMessage(({ name }) => `« ${name} »`, 'name')).toEqual(['« ', ' »']);
	});

	it('gives the whole text when the value is not in it', () => {
		expect(splitMessage('A screen', 'name')).toEqual(['A screen', '']);
	});
});

describe('useMessages', () => {
	it('gives the English texts without a provider', () => {
		expect(mount(Texts).text()).toBe('Messages | Leave | 3 participants');
	});

	it('gives the texts of the provider, and the default of a key that it does not have', () => {
		const wrapper = mount(MessagesProvider, {
			props: {
				messages: { 'chat.title': 'Nachrichten', 'participants.other': '{count} Teilnehmer' },
				locale: 'de-DE',
			},
			slots: { default: () => h(Texts) },
		});

		expect(wrapper.text()).toBe('Nachrichten | Leave | 3 Teilnehmer');
		expect(wrapper.get('p').attributes('lang')).toBe('de-DE');
	});

	it('follows a change of the texts', async () => {
		const messages = ref<Partial<LkMessages>>({ 'chat.title': 'Nachrichten' });
		const wrapper = mount(
			defineComponent({
				setup: () => () =>
					h(MessagesProvider, { messages: messages.value }, { default: () => h(Texts) }),
			}),
		);

		messages.value = { 'chat.title': 'Berichten' };
		await nextTick();

		expect(wrapper.text()).toContain('Berichten');
	});

	it('changes only its own keys inside another provider', () => {
		const wrapper = mount(MessagesProvider, {
			props: { messages: { 'chat.title': 'Nachrichten', 'control.leave': 'Verlassen' } },
			slots: {
				default: () =>
					h(
						MessagesProvider,
						{ messages: { 'control.leave': 'Auflegen' } },
						{ default: () => h(Texts) },
					),
			},
		});

		expect(wrapper.text()).toBe('Nachrichten | Auflegen | 3 participants');
	});
});

describe('defaultMessages', () => {
	it('has a text for every key', () => {
		for (const [key, message] of Object.entries(defaultMessages)) {
			expect(message, key).not.toBe('');
		}
	});
});
