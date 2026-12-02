import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators';
import { DisconnectButton } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/DisconnectButton',
	component: DisconnectButton,
	decorators: [withRoom],
	args: { stopTracks: true },
	render: (args) => ({
		setup() {
			return () => h(DisconnectButton, args, { default: () => 'Leave room' });
		},
	}),
} satisfies Meta<typeof DisconnectButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
