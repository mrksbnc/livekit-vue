import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { withRoom } from '#stories/support/decorators';
import { StartAudio } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/StartAudio',
	component: StartAudio,
	decorators: [withRoom],
	args: { label: 'Allow audio' },
	parameters: {
		docs: {
			description: {
				component:
					'Renders only while the browser blocks audio playback, so it can stay hidden here.',
			},
		},
	},
} satisfies Meta<typeof StartAudio>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
