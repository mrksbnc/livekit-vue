import { withLayout, withRoom } from '#stories/support/decorators';
import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { ControlBar } from '@/components';

const meta = {
	title: 'Prefabs/ControlBar',
	component: ControlBar,
	decorators: [withLayout, withRoom],
	argTypes: {
		variation: { control: 'inline-radio', options: ['minimal', 'verbose', 'textOnly'] },
	},
	args: {
		variation: 'verbose',
		saveUserChoices: false,
		controls: {
			microphone: true,
			camera: true,
			screenShare: true,
			chat: true,
			settings: false,
			leave: true,
		},
	},
} satisfies Meta<typeof ControlBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Verbose: Story = {};

export const Minimal: Story = {
	args: { variation: 'minimal' },
};

export const TextOnly: Story = {
	args: { variation: 'textOnly' },
};

export const LeaveOnly: Story = {
	args: {
		controls: { microphone: false, camera: false, screenShare: false, chat: false, leave: true },
	},
};
