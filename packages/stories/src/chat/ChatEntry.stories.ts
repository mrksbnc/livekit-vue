import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant } from 'livekit-client';

import { MOCK_PARTICIPANT } from '#stories/support/decorators';
import { ChatEntry, formatChatMessageLinks } from '@mrksbnc/livekit-vue';

const sender = new Participant(
	MOCK_PARTICIPANT.sid,
	MOCK_PARTICIPANT.identity,
	MOCK_PARTICIPANT.name,
);

const meta = {
	title: 'Chat/ChatEntry',
	component: ChatEntry,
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

export const Default: Story = {};

export const WithLinks: Story = {
	args: { messageFormatter: formatChatMessageLinks },
};

export const Grouped: Story = {
	args: { hideName: true, hideTimestamp: true },
};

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
