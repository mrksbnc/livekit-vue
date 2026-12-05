import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import { RoomHeader } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/RoomHeader',
	component: RoomHeader,
	decorators: [withRoom],
	argTypes: {
		room: {
			description: 'The room to show. Without it, the component reads the room context.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		name: {
			description: 'The title to show instead of the name of the room.',
			control: 'text',
		},
		participantCount: {
			description: 'Shows how many participants are in the room.',
			control: 'boolean',
		},
		raisedHands: {
			description: 'Shows who has a raised hand.',
			control: 'boolean',
		},
		callDuration: {
			description: 'Shows how long the call lasts.',
			control: 'boolean',
		},
		callStartedAt: {
			description:
				'When the call started, as a date or in milliseconds. Without it, the duration counts from the time you joined.',
			control: 'date',
			table: { type: { summary: 'Date | number' } },
		},
		size: { description: 'The size of the header.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		title: {
			description: 'Replaces the title. Gets `title`, the `name` prop or the name of the room.',
			control: false,
		},
		default: {
			description: 'Items at the end of the header, such as a button.',
			control: false,
		},
	},
	args: {
		name: 'Weekly standup',
		participantCount: true,
		raisedHands: true,
		callDuration: true,
		unstyled: false,
	},
} satisfies Meta<typeof RoomHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The title, the participant count and the duration of the call. */
export const Default: Story = {};

/** A button at the end of the header, through the default slot. */
export const WithActions: Story = {
	render: (args) => ({
		setup() {
			return () =>
				h(RoomHeader, args, {
					default: () => h('button', { class: 'lk-button', type: 'button' }, 'Invite'),
				});
		},
	}),
};

/** Participants with a raised hand. The button opens the queue. */
export const RaisedHands: Story = {
	parameters: { raisedHands: [1, 0] },
	play: async ({ canvas, canvasElement }) => {
		await expect(await canvas.findByRole('button', { name: /^Raised hands/u })).toBeVisible();

		// The button must not make the header taller, or every tile moves when a hand goes up.
		const [header] = canvasElement.getElementsByClassName('lk-room-header');

		if (header === undefined) {
			throw new Error('The story has no room header.');
		}

		const { lineHeight, paddingBlockStart, paddingBlockEnd } = getComputedStyle(header);
		const oneLine =
			Number.parseFloat(lineHeight) +
			Number.parseFloat(paddingBlockStart) +
			Number.parseFloat(paddingBlockEnd);

		await expect(header.getBoundingClientRect().height).toBe(oneLine);
	},
};

/** In a narrow parent, the title ends in an ellipsis. The other items keep their width. */
export const Narrow: Story = {
	...WithActions,
	args: { name: 'Weekly standup of the platform team' },
	decorators: [
		() => ({
			template: '<div style="display: flex; inline-size: 18rem"><div><story /></div></div>',
		}),
	],
	play: async ({ canvas, canvasElement }) => {
		const button = await canvas.findByRole('button', { name: 'Invite' });
		const [header] = canvasElement.getElementsByClassName('lk-room-header');
		const end = header?.getBoundingClientRect().right ?? 0;

		await expect(header?.getBoundingClientRect().width).toBeLessThanOrEqual(288);
		await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(end);
	},
};

/** Without `name`, the header shows the name of the room. */
export const RoomNameTitle: Story = {
	args: { name: undefined },
};
