import { withRoom } from '#stories/support/decorators';
import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { RoomName } from '@/components';

const meta = {
	title: 'Room/RoomName',
	component: RoomName,
	decorators: [withRoom],
	argTypes: {
		childrenPosition: { control: 'inline-radio', options: ['before', 'after'] },
	},
} satisfies Meta<typeof RoomName>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLabel: Story = {
	args: { childrenPosition: 'before' },
	render: (args) => ({
		setup() {
			return () => h(RoomName, args, { default: () => 'Room: ' });
		},
	}),
};
