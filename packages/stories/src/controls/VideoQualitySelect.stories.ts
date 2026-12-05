import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { VideoQualitySelect } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/VideoQualitySelect',
	component: VideoQualitySelect,
	decorators: [withRoom],
	argTypes: {
		kind: {
			description:
				'What to set: the quality of the video you receive, or the resolution of your camera.',
			control: 'inline-radio',
			options: ['receive', 'send'],
		},
		size: { description: 'The size of the buttons.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description:
				'Replaces the button of each option. Gets `value`, `label`, `hint`, `active`, `disabled` and `select`.',
			control: false,
		},
		...eventArgTypes({
			error: 'Emitted when the camera cannot restart with the resolution.',
		}),
	},
	args: {
		kind: 'receive',
		onError: fn(),
	},
} satisfies Meta<typeof VideoQualitySelect>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The quality of the video from the other participants. */
export const Receive: Story = {};

/** The resolution of your camera. */
export const Send: Story = {
	args: { kind: 'send' },
};
