import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, waitFor, within } from 'storybook/test';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withLastParticipantSpeaking, withRoom, withStage } from '#stories/support/decorators.ts';
import { formatChatMessageLinks, VideoConference } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/VideoConference',
	component: VideoConference,
	decorators: [withStage, withRoom],
	parameters: { layout: 'fullscreen' },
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
		settingsButton: {
			description: 'Shows the settings button in the control bar.',
			control: 'boolean',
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
		maxTilesPerPage: {
			description:
				'The most tiles on a page of the grid. A page shows fewer when they would be flat or tiny.',
			control: { type: 'number', min: 1 },
			table: { defaultValue: { summary: '9' } },
		},
		size: { description: 'The size of the controls.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		settings: {
			description:
				'The content of the settings. Without it, the settings show the quality of the incoming video and the resolution of your camera.',
			control: false,
		},
		controls: { description: 'Extra controls at the end of the control bar.', control: false },
		'room-header': { description: 'Items at the end of the room header.', control: false },
		'microphone-menu': {
			description: 'Items at the end of the microphone menu. Gets `track` and `close`.',
			control: false,
		},
		'camera-menu': {
			description: 'Items at the end of the camera menu. Gets `track` and `close`.',
			control: false,
		},
		...eventArgTypes({
			participantNotice:
				'Emitted when someone joins or leaves, also when `participantNotices` is `false`.',
			chatSend: 'Emitted with the text when you send a chat message.',
			deviceError:
				'Emitted with the `source` and the `error` when a device does not start, or when the camera cannot restart with a resolution.',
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
		settingsButton: true,
		raiseHandButton: true,
		raisedHandSound: false,
		onParticipantNotice: fn(),
		onChatSend: fn(),
		onDeviceError: fn(),
		onHandRaised: fn(),
		onRaiseHandError: fn(),
	},
} satisfies Meta<typeof VideoConference>;

export default meta;

type Story = StoryObj<typeof meta>;

const expectOneRow: NonNullable<Story['play']> = async ({ canvas, canvasElement }) => {
	const microphone = await canvas.findByRole('button', { name: 'Microphone' });
	const leave = await canvas.findByRole('button', { name: 'Leave' });
	const [conference] = canvasElement.getElementsByClassName('lk-video-conference');

	if (conference === undefined) {
		throw new Error('The story has no conference.');
	}

	const { left, right } = conference.getBoundingClientRect();
	const first = microphone.getBoundingClientRect();
	const last = leave.getBoundingClientRect();

	await expect(first.left).toBeGreaterThanOrEqual(left);
	await expect(last.right).toBeLessThanOrEqual(right);
	await expect(last.top).toBe(first.top);

	// A finger still hits the smallest button.
	const widths = [...conference.querySelectorAll('.lk-control-bar button')].map(
		(button) => button.getBoundingClientRect().width,
	);

	await expect(Math.min(...widths)).toBeGreaterThanOrEqual(24);
};

/** A video call with a grid, a control bar and a chat. */
export const Default: Story = {};

/** The settings button opens the video quality: what you receive, and what your camera sends. */
export const Settings: Story = {
	play: async ({ canvas, userEvent }) => {
		const toggle = await canvas.findByRole('button', { name: 'Settings' });

		await userEvent.click(toggle);

		const settings = await canvas.findByRole('dialog', { name: 'Settings' });
		const receive = within(settings).getByRole('list', { name: 'Video you receive' });

		await expect(settings).toHaveFocus();
		await expect(within(receive).getByRole('button', { name: /^High/u })).toHaveAttribute(
			'aria-current',
			'true',
		);

		await userEvent.click(within(receive).getByRole('button', { name: /^Medium/u }));
		await expect(within(receive).getByRole('button', { name: /^Medium/u })).toHaveAttribute(
			'aria-current',
			'true',
		);

		// Escape closes the settings, and the focus returns to the button.
		await userEvent.keyboard('{Escape}');
		await expect(settings).not.toBeVisible();
		await expect(toggle).toHaveFocus();
		await userEvent.click(toggle);
	},
};

/** While the camera is off, the settings say why the resolution of the camera can not change. */
export const SettingsWithCameraOff: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Camera' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Settings' }));

		const send = await canvas.findByRole('list', { name: 'Video you send' });
		const note = await within(send).findByText('Turn on your camera to change this.');
		const buttons = within(send).getAllByRole('button');
		const boxes = buttons.map((button) => button.getBoundingClientRect());

		await expect(buttons.every((button) => button.hasAttribute('disabled'))).toBe(true);
		// The options are one row under the note, and each has a width.
		await expect(Math.min(...boxes.map((box) => box.top))).toBeGreaterThanOrEqual(
			note.getBoundingClientRect().bottom,
		);
		await expect(Math.min(...boxes.map((box) => box.width))).toBeGreaterThan(40);
	},
};

/** Two participants and you have a raised hand. The badge is on each tile, and the header shows the queue. */
export const RaisedHands: Story = {
	parameters: { raisedHands: [1, 0] },
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Raise hand' }));

		await expect(await canvas.findByRole('button', { name: 'Lower hand' })).toBeVisible();
		await waitFor(() =>
			expect(canvas.getAllByRole('img', { name: 'Raised hand' })).toHaveLength(3),
		);

		// The header names the participant whose hand is up longest, and opens the queue.
		const button = canvas.getByRole('button', { name: /^Raised hands/u });

		await userEvent.click(button);

		const queue = await canvas.findByRole('group', { name: 'Raised hands' });
		const names = within(queue)
			.getAllByRole('listitem')
			.map((item) => item.textContent.trim());

		await expect(names).toHaveLength(3);
		await expect(names[2]).toBe('You');
		await expect(button).toHaveTextContent(names[0] ?? '');
	},
};

/** A participant on another page raises a hand, and moves to the first page. */
export const RaisedHandOnAnotherPage: Story = {
	globals: { participantCount: '37' },
	parameters: { raisedHands: [30] },
	play: async ({ canvas }) => {
		await waitFor(() =>
			expect(canvas.getAllByRole('img', { name: 'Raised hand' })).toHaveLength(1),
		);
		await expect(await canvas.findByRole('button', { name: /^Next page/u })).toBeVisible();
	},
};

/** A call of the width of a small phone. The controls shrink to fit in one row. */
export const Phone: Story = {
	decorators: [
		() => ({
			template:
				'<div style="block-size: 35rem; inline-size: 20rem; max-inline-size: 100%"><story /></div>',
		}),
	],
	play: expectOneRow,
};

/** In a narrow call, the chat covers the tiles and leaves the controls free. */
export const PhoneChat: Story = {
	decorators: [
		() => ({
			template:
				'<div style="block-size: 35rem; inline-size: 20rem; max-inline-size: 100%"><story /></div>',
		}),
	],
	play: async ({ canvas, userEvent }) => {
		await canvas.findAllByRole('button', { name: 'Pin' });
		await userEvent.click(await canvas.findByRole('button', { name: 'Chat' }));

		const message = await canvas.findByRole('textbox', { name: 'Message' });
		const chat = message.closest('.lk-chat');
		const microphone = canvas.getByRole('button', { name: 'Microphone' });

		if (chat === null) {
			throw new Error('The story has no chat.');
		}

		await waitFor(async () => {
			const { width, bottom } = chat.getBoundingClientRect();

			await expect(width).toBeCloseTo(304, 0);
			await expect(bottom).toBeLessThanOrEqual(microphone.getBoundingClientRect().top);
		});

		// The keyboard and the screen reader skip the covered tiles.
		await waitFor(() => expect(canvas.queryAllByRole('button', { name: 'Pin' })).toHaveLength(0));
	},
};

/** When the controls need two rows, the chat and the settings end above both of them. */
export const TwoRowsOfControls: Story = {
	decorators: [
		() => ({
			template:
				'<div style="block-size: 35rem; inline-size: 13rem; max-inline-size: 100%"><story /></div>',
		}),
	],
	play: async ({ canvas, canvasElement, userEvent }) => {
		const microphone = await canvas.findByRole('button', { name: 'Microphone' });
		const leave = canvas.getByRole('button', { name: 'Leave' });

		await expect(leave.getBoundingClientRect().top).toBeGreaterThan(
			microphone.getBoundingClientRect().top,
		);

		await userEvent.click(canvas.getByRole('button', { name: 'Settings' }));

		const settings = await canvas.findByRole('dialog', { name: 'Settings' });

		await expect(settings.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			microphone.getBoundingClientRect().top,
		);

		await userEvent.click(canvas.getByRole('button', { name: 'Settings' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Chat' }));

		const [chat] = canvasElement.getElementsByClassName('lk-chat');

		await waitFor(() =>
			expect(chat?.getBoundingClientRect().bottom).toBe(
				canvasElement.querySelector('.lk-control-bar')?.getBoundingClientRect().top,
			),
		);
	},
};

/** The header, the chat and the controls stay out of the notch and the home indicator. */
export const SafeArea: Story = {
	decorators: [
		() => ({
			template: `<div
				style="
					block-size: 40rem;
					inline-size: 24rem;
					max-inline-size: 100%;
					--vlk-safe-area-top: 59px;
					--vlk-safe-area-right: 10px;
					--vlk-safe-area-bottom: 34px;
					--vlk-safe-area-left: 20px;
				"
			>
				<story />
			</div>`,
		}),
	],
	play: async ({ canvas, canvasElement, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Chat' }));

		const box = (name: string): DOMRect => {
			const [element] = canvasElement.getElementsByClassName(name);

			if (element === undefined) {
				throw new Error(`The story has no ${name}.`);
			}

			return element.getBoundingClientRect();
		};

		const screen = box('lk-video-conference');
		const header = box('lk-room-header');
		const bar = box('lk-control-bar');
		const gap = 8;

		await expect(header.top).toBe(screen.top + 59);
		await expect(header.left).toBe(screen.left + 20);
		await expect(bar.right).toBe(screen.right - 10);
		await expect(bar.bottom).toBe(screen.bottom - 34);

		await waitFor(async () => {
			const chat = box('lk-chat');

			await expect(chat.top).toBe(header.top + gap);
			await expect(chat.left).toBe(header.left + gap);
			await expect(chat.right).toBe(bar.right - gap);
			await expect(chat.bottom).toBe(bar.top);
		});
	},
};

/**
 * In a call of medium width, such as on a tablet, the chat keeps its width next to the tiles. It is
 * as high as the tiles, below the header, and the controls keep one row below both.
 */
export const TabletChat: Story = {
	decorators: [
		() => ({
			template:
				'<div style="block-size: 100%; inline-size: 48rem; max-inline-size: 100%"><story /></div>',
		}),
	],
	play: async ({ canvas, canvasElement, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Chat' }));

		const message = await canvas.findByRole('textbox', { name: 'Message' });
		const chat = message.closest('.lk-chat');
		const tiles = canvasElement.querySelector('.lk-grid-layout');
		const header = canvasElement.querySelector('.lk-room-header');

		if (chat === null || tiles === null || header === null) {
			throw new Error('The story has no chat, no tiles or no header.');
		}

		await waitFor(() => expect(chat.getBoundingClientRect().width).toBeCloseTo(288, 0));

		const firstTile = tiles.querySelector('.lk-participant-tile')?.getBoundingClientRect();

		await expect(chat.getBoundingClientRect().top).toBe(firstTile?.top);
		await expect(header.getBoundingClientRect().right).toBeGreaterThan(
			chat.getBoundingClientRect().left,
		);

		const microphone = canvas.getByRole('button', { name: 'Microphone' });
		const leave = canvas.getByRole('button', { name: 'Leave' });

		await expect(leave.getBoundingClientRect().top).toBe(microphone.getBoundingClientRect().top);
		await expect(chat.getBoundingClientRect().bottom).toBeLessThan(
			microphone.getBoundingClientRect().top,
		);
	},
};

/** Links in chat messages render as anchors. */
export const WithLinkFormatter: Story = {
	args: { chatMessageFormatter: formatChatMessageLinks },
};

/** A call with 37 people. The buttons above the tiles go to the other pages. */
export const ManyParticipants: Story = {
	globals: { participantCount: '37' },
};

/** The participant who joined last speaks, so they move from the last page to the first one. */
export const SpeakerOnAnotherPage: Story = {
	globals: { participantCount: '37' },
	decorators: [withLastParticipantSpeaking],
	play: async ({ canvas }) => {
		await waitFor(() => expect(canvas.getByText('Andrew Yao')).toBeVisible(), { timeout: 5000 });
	},
};

/** A pinned participant. Each tile shows its pin button on hover. The button of the large tile unpins it. */
export const PinnedParticipant: Story = {
	play: async ({ canvas, canvasElement, userEvent }) => {
		const tile = await waitFor(() => {
			const name = canvas.getByText('Alan Turing');
			const element = name.closest<HTMLElement>('.lk-participant-tile');

			if (element === null) {
				throw new Error('Alan Turing has no tile.');
			}

			return element;
		});

		await userEvent.click(within(tile).getByRole('button', { name: 'Pin' }));

		await waitFor(() => {
			const focused = canvasElement.querySelector<HTMLElement>(
				'.lk-focus-layout > .lk-participant-tile',
			);

			return expect(focused).toHaveTextContent('Alan Turing');
		});

		// The button shows on hover, which the events of a play function do not trigger.
		await expect(canvas.getByRole('button', { name: 'Unpin' })).toBeInTheDocument();
	},
};
