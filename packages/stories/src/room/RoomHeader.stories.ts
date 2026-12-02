import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators';
import { RoomHeader } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/RoomHeader',
	component: RoomHeader,
	decorators: [withRoom],
	args: { name: 'Weekly standup', participantCount: true },
} satisfies Meta<typeof RoomHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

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
