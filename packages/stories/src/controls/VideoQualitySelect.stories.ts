import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';

import { withRoom } from '#stories/support/decorators';
import { VideoQualitySelect } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/VideoQualitySelect',
	component: VideoQualitySelect,
	decorators: [withRoom],
	argTypes: {
		kind: { control: 'inline-radio', options: ['receive', 'send'] },
	},
	args: {
		kind: 'receive',
		onError: fn(),
	},
} satisfies Meta<typeof VideoQualitySelect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Receive: Story = {};

export const Send: Story = {
	args: { kind: 'send' },
};
