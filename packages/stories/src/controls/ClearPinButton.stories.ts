import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withLayout } from '#stories/support/decorators';
import { ClearPinButton } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/ClearPinButton',
	component: ClearPinButton,
	decorators: [withLayout],
	args: { disabled: false },
	render: (args) => ({
		setup() {
			return () => h(ClearPinButton, args, { default: () => 'Back to grid' });
		},
	}),
} satisfies Meta<typeof ClearPinButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {
	args: { disabled: true },
};
