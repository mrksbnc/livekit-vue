import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { withRoom } from '#stories/support/decorators';
import { VoiceAssistantControlBar } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/VoiceAssistantControlBar',
	component: VoiceAssistantControlBar,
	decorators: [withRoom],
	args: {
		saveUserChoices: false,
		controls: { microphone: true, leave: true },
	},
} satisfies Meta<typeof VoiceAssistantControlBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutLeave: Story = {
	args: { controls: { microphone: true, leave: false } },
};
