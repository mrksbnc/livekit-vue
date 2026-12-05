import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import { RoomName } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/RoomName',
	component: RoomName,
	decorators: [withRoom],
	argTypes: {
		room: {
			description: 'The room to name. Without it, the component reads the room context.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		childrenPosition: {
			description: 'Where the default slot goes: before or after the name.',
			control: 'inline-radio',
			options: ['before', 'after'],
		},
		size: { description: 'The size of the text.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'Content before or after the name, as `childrenPosition` sets.',
			control: false,
		},
	},
	args: { childrenPosition: 'before', unstyled: false },
} satisfies Meta<typeof RoomName>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The name of the room. */
export const Default: Story = {};

/** A label before the name, through the default slot. */
export const WithLabel: Story = {
	render: (args) => ({
		setup() {
			return () => h(RoomName, args, { default: () => 'Room: ' });
		},
	}),
};
