import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators';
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
	args: { name: 'Weekly standup', participantCount: true, callDuration: true, unstyled: false },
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

/** Without `name`, the header shows the name of the room. */
export const RoomNameTitle: Story = {
	args: { name: undefined },
};
