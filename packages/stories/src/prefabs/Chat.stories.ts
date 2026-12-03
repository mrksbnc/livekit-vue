import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { withLayout, withRoom } from '#stories/support/decorators';
import { Chat, formatChatMessageLinks } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/Chat',
	component: Chat,
	decorators: [withLayout, withRoom],
	args: { placeholder: 'Enter a message...' },
} satisfies Meta<typeof Chat>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLinkFormatter: Story = {
	args: { messageFormatter: formatChatMessageLinks },
};

const now = Date.now();

/** Messages from a Slack channel among the room messages, and a chat that only emits `send`. */
export const WithExternalMessages: Story = {
	args: {
		sendToRoom: false,
		externalMessages: [
			{
				id: 'slack-1',
				timestamp: now - 120_000,
				message: 'Joining in five minutes.',
				author: { name: 'Kim Park' },
				source: 'Slack',
			},
			{
				id: 'slack-2',
				timestamp: now - 60_000,
				message: 'Can someone share the agenda?',
				author: { name: 'Lee Chen' },
				source: 'Slack',
			},
		],
	},
};
