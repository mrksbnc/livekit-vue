import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { withRoom, withStage } from '#stories/support/decorators';
import { AudioConference } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/AudioConference',
	component: AudioConference,
	decorators: [withStage, withRoom],
	parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AudioConference>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
