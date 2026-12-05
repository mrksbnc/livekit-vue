import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { VoiceAssistantControlBar } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/VoiceAssistantControlBar',
	component: VoiceAssistantControlBar,
	decorators: [withRoom],
	argTypes: {
		controls: {
			description: 'The controls to show.',
			control: 'object',
			table: { type: { summary: 'VoiceAssistantControlBarControls' } },
		},
		saveUserChoices: {
			description: 'Saves the microphone and its state for the next visit.',
			control: 'boolean',
		},
		size: { description: 'The size of the buttons.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Extra controls at the end of the bar.', control: false },
		...eventArgTypes({
			deviceError: 'Emitted with the `source` and the `error` when a device fails.',
		}),
	},
	args: {
		saveUserChoices: false,
		onDeviceError: fn(),
		controls: { microphone: true, leave: true },
	},
} satisfies Meta<typeof VoiceAssistantControlBar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The microphone and the leave button. */
export const Default: Story = {};

/** Without the leave button. */
export const WithoutLeave: Story = {
	args: { controls: { microphone: true, leave: false } },
};
