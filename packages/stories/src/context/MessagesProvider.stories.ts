import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withLayout, withRoom } from '#stories/support/decorators.ts';
import { ControlBar, MessagesProvider, type LkMessages } from '@mrksbnc/livekit-vue';

const GERMAN: Partial<LkMessages> = {
	'device.microphone': 'Mikrofon',
	'device.camera': 'Kamera',
	'device.speaker': 'Lautsprecher',
	'device.chooseMicrophone': 'Mikrofon wählen',
	'device.chooseCamera': 'Kamera wählen',
	'device.chooseSpeaker': 'Lautsprecher wählen',
	'control.shareScreen': 'Bildschirm teilen',
	'control.stopScreenShare': 'Teilen beenden',
	'control.raiseHand': 'Hand heben',
	'control.lowerHand': 'Hand senken',
	'control.chat': 'Chat',
	'control.settings': 'Einstellungen',
	'control.leave': 'Verlassen',
};

const meta = {
	title: 'Context/MessagesProvider',
	component: MessagesProvider,
	decorators: [withLayout, withRoom],
	argTypes: {
		messages: {
			description: 'The texts to change, by key. A key that is not here keeps its text.',
			control: 'object',
			table: { type: { summary: 'Partial<LkMessages>' } },
		},
		locale: {
			description:
				'The language for dates, times and plurals, as a BCP 47 tag such as `de-DE`. Without it, the components use the language of the browser.',
			control: 'text',
		},
		default: { description: 'The content.', control: false },
	},
	args: { messages: GERMAN, locale: 'de-DE' },
	render: (args) => ({
		setup() {
			return () =>
				h(MessagesProvider, args, () =>
					h(ControlBar, { variation: 'verbose', controls: { chat: true, settings: true } }),
				);
		},
	}),
} satisfies Meta<typeof MessagesProvider>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A control bar in German. */
export const German: Story = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole('button', { name: 'Verlassen' })).toBeVisible();
		await expect(canvas.getByRole('button', { name: 'Mikrofon' })).toBeVisible();
		await expect(canvas.queryByRole('button', { name: 'Leave' })).toBeNull();
	},
};

/** One key changes one text. Every other text stays English. */
export const OneText: Story = {
	args: { messages: { 'control.leave': 'Hang up' }, locale: undefined },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole('button', { name: 'Hang up' })).toBeVisible();
		await expect(canvas.getByRole('button', { name: 'Microphone' })).toBeVisible();
	},
};
