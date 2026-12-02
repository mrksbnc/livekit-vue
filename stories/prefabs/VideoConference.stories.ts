import { withRoom, withStage } from '#stories/support/decorators';
import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { formatChatMessageLinks, VideoConference } from '@/components';

const meta = {
	title: 'Prefabs/VideoConference',
	component: VideoConference,
	decorators: [withStage, withRoom],
	parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof VideoConference>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLinkFormatter: Story = {
	args: { chatMessageFormatter: formatChatMessageLinks },
};
