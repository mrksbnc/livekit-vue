import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn } from 'storybook/test';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withLayout, withRoom } from '#stories/support/decorators.ts';
import { Chat, formatChatMessageLinks } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/Chat',
	component: Chat,
	decorators: [withLayout, withRoom],
	argTypes: {
		placeholder: {
			description: 'The placeholder of the message field.',
			control: 'text',
		},
		messageFormatter: {
			description: 'Turns the text of each message into what the chat renders.',
			control: false,
			table: { type: { summary: '(message: string) => VNodeChild' } },
		},
		externalMessages: {
			description:
				'Messages from outside the room, such as a Slack channel, shown among the others by time.',
			control: 'object',
		},
		sendToRoom: {
			description:
				'Sends what you type to the room. With `false`, the chat only emits `send`, and your app delivers the message.',
			control: 'boolean',
		},
		channelTopic: {
			description: 'The topic of the data messages that carry the chat.',
			control: 'text',
		},
		messageEncoder: {
			description: 'Encodes a message before the room sends it.',
			control: false,
			table: { type: { summary: 'MessageEncoder' } },
		},
		messageDecoder: {
			description: 'Decodes a message that the room receives.',
			control: false,
			table: { type: { summary: 'MessageDecoder' } },
		},
		size: { description: 'The size of the chat.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description:
				'Replaces the entry of each message. Gets `entry`, `index`, `hideName` and `hideTimestamp`.',
			control: false,
		},
		header: {
			description: 'Replaces the title of the chat, `Messages`.',
			control: false,
		},
		empty: {
			description: 'Replaces the note that the chat shows before the first message.',
			control: false,
		},
		...eventArgTypes({
			send: 'Emitted with the text when you send a message. With `sendToRoom`, it fires after the room received it.',
			sendError: 'Emitted when the room cannot send the message.',
		}),
	},
	args: {
		placeholder: 'Enter a message...',
		sendToRoom: true,
		onSend: fn(),
		onSendError: fn(),
	},
} satisfies Meta<typeof Chat>;

export default meta;

type Story = StoryObj<typeof meta>;

/** An empty chat. Send a message to see it in the list. */
export const Default: Story = {};

/** Links in messages render as anchors. */
export const WithLinkFormatter: Story = {
	args: { messageFormatter: formatChatMessageLinks },
};

/** A chat in a narrow container. The content takes the width of the chat. */
export const Narrow: Story = {
	decorators: [
		() => ({ template: '<div style="display: flex; inline-size: 14rem"><story /></div>' }),
	],
	play: async ({ canvas, canvasElement }) => {
		const chat = canvasElement.querySelector('.lk-chat');
		const button = await canvas.findByRole('button', { name: 'Send' });

		await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(
			chat?.getBoundingClientRect().right ?? 0,
		);
	},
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
