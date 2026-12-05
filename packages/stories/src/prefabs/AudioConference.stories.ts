import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, waitFor } from 'storybook/test';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom, withStage } from '#stories/support/decorators.ts';
import { AudioConference, formatChatMessageLinks } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/AudioConference',
	component: AudioConference,
	decorators: [withStage, withRoom],
	parameters: { layout: 'fullscreen', participantAudio: true },
	argTypes: {
		chatMessageFormatter: {
			description: 'Turns the text of each chat message into what the chat renders.',
			control: false,
			table: { type: { summary: '(message: string) => VNodeChild' } },
		},
		chatMessageEncoder: {
			description: 'Encodes a chat message before the room sends it.',
			control: false,
			table: { type: { summary: 'MessageEncoder' } },
		},
		chatMessageDecoder: {
			description: 'Decodes a chat message that the room receives.',
			control: false,
			table: { type: { summary: 'MessageDecoder' } },
		},
		chatExternalMessages: {
			description: 'Messages from outside the room, such as a Slack channel, for the chat.',
			control: 'object',
		},
		chatSendToRoom: {
			description:
				'Sends chat messages to the room. With `false`, the chat only emits `chat-send`.',
			control: 'boolean',
		},
		participantNotices: {
			description: 'Shows a notice when someone joins or leaves.',
			control: 'boolean',
		},
		roomHeader: {
			description: 'Shows the room name and the number of participants above the stage.',
			control: 'boolean',
		},
		callDuration: {
			description: 'Shows how long the call lasts in the room header.',
			control: 'boolean',
		},
		callStartedAt: {
			description:
				'When the call started, as a date or in milliseconds. Without it, the duration counts from the time you joined.',
			control: 'date',
			table: { type: { summary: 'Date | number' } },
		},
		raiseHandButton: {
			description:
				'Shows the button that raises the hand in the control bar. Needs the `canUpdateOwnMetadata` grant.',
			control: 'boolean',
		},
		raisedHandSound: {
			description:
				'Plays a short sound when someone raises a hand. It is silent while the audio is muted.',
			control: 'boolean',
		},
		size: { description: 'The size of the controls.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		controls: {
			description: 'Extra controls at the end of the control bar.',
			control: false,
		},
		'room-header': {
			description: 'Items at the end of the room header.',
			control: false,
		},
		'microphone-menu': {
			description: 'Items at the end of the microphone menu. Gets `track` and `close`.',
			control: false,
		},
		...eventArgTypes({
			participantNotice:
				'Emitted when someone joins or leaves, also when `participantNotices` is `false`.',
			chatSend: 'Emitted with the text when you send a chat message.',
			handRaised: 'Emitted when someone raises a hand, with the `participant` and `raisedAt`.',
			raiseHandError:
				'Emitted with the error when the server does not accept a raised or lowered hand.',
		}),
	},
	args: {
		chatSendToRoom: true,
		participantNotices: true,
		roomHeader: true,
		callDuration: true,
		raiseHandButton: true,
		raisedHandSound: false,
		onParticipantNotice: fn(),
		onChatSend: fn(),
		onHandRaised: fn(),
		onRaiseHandError: fn(),
	},
} satisfies Meta<typeof AudioConference>;

export default meta;

type Story = StoryObj<typeof meta>;

/** An audio call with a tile for each participant, a control bar and a chat. */
export const Default: Story = {};

/** Links in chat messages render as anchors. */
export const WithLinkFormatter: Story = {
	args: { chatMessageFormatter: formatChatMessageLinks },
};

/** Two participants have a raised hand. The badge is on each tile, and the header shows the queue. */
export const RaisedHands: Story = {
	parameters: { raisedHands: [1, 0] },
	play: async ({ canvas }) => {
		await waitFor(() =>
			expect(canvas.getAllByRole('img', { name: 'Raised hand' })).toHaveLength(2),
		);
		await expect(canvas.getByRole('button', { name: /^Raised hands/u })).toBeVisible();
	},
};

/** On a phone, the tiles keep their size, and the stage scrolls to the ones that do not fit. */
export const Phone: Story = {
	globals: { participantCount: '8' },
	decorators: [
		() => ({
			template:
				'<div style="block-size: 35rem; inline-size: 20rem; max-inline-size: 100%"><story /></div>',
		}),
	],
	play: async ({ canvasElement }) => {
		const tiles = await waitFor(() => {
			const elements = [...canvasElement.getElementsByClassName('lk-participant-audio-tile')];

			if (elements.length < 8) {
				throw new Error('The story has fewer than eight tiles.');
			}

			return elements.map((element) => element.getBoundingClientRect());
		});
		const [stage] = canvasElement.getElementsByClassName('lk-audio-conference-stage');
		const overlaps = tiles.some((tile, index) => {
			const next = tiles[index + 1];

			return next !== undefined && next.left === tile.left && next.top < tile.bottom;
		});

		await expect(overlaps).toBe(false);
		// Nothing is above the start of the scroll area.
		await expect(tiles[0]?.top).toBeGreaterThanOrEqual(stage?.getBoundingClientRect().top ?? 0);
	},
};
