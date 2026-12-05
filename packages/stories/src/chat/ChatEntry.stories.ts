import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant } from 'livekit-client';

import { MOCK_PARTICIPANT } from '#stories/support/decorators.ts';
import { ChatEntry, formatChatMessageLinks } from '@mrksbnc/livekit-vue';

const sender = new Participant(
	MOCK_PARTICIPANT.sid,
	MOCK_PARTICIPANT.identity,
	MOCK_PARTICIPANT.name,
);

const meta = {
	title: 'Chat/ChatEntry',
	component: ChatEntry,
	// The entry is a list item, so it needs a list around it.
	decorators: [() => ({ template: '<ul class="lk-list lk-chat-messages"><story /></ul>' })],
	argTypes: {
		entry: {
			description: 'The message to show.',
			control: 'object',
			table: { type: { summary: 'ReceivedChatMessage' } },
		},
		hideName: { description: 'Hides the name of the sender.', control: 'boolean' },
		hideTimestamp: { description: 'Hides the time of the message.', control: 'boolean' },
		messageFormatter: {
			description: 'Turns the text of the message into what the entry renders.',
			control: false,
			table: { type: { summary: '(message: string) => VNodeChild' } },
		},
		size: { description: 'The size of the entry.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
	},
	args: {
		entry: {
			id: 'message-1',
			timestamp: Date.UTC(2026, 0, 1, 9, 30),
			message: 'Hello! The notes are at https://livekit.io, have a look.',
			from: sender,
		},
		hideName: false,
		hideTimestamp: false,
	},
} satisfies Meta<typeof ChatEntry>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The sender, the time and the text. */
export const Default: Story = {};

/** Links in the message render as anchors. */
export const WithLinks: Story = {
	args: { messageFormatter: formatChatMessageLinks },
};

/** A message that follows another one from the same sender. */
export const Grouped: Story = {
	args: { hideName: true, hideTimestamp: true },
};

/** An entry with an `editTimestamp`. */
export const Edited: Story = {
	args: {
		entry: {
			id: 'message-2',
			timestamp: Date.UTC(2026, 0, 1, 9, 30),
			editTimestamp: Date.UTC(2026, 0, 1, 9, 31),
			message: 'This message was edited.',
			from: sender,
		},
	},
};
