import { withLayout, withRoom } from '#stories/support/decorators';
import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { Chat, formatChatMessageLinks } from '@/components';

const meta = {
	title: 'Prefabs/Chat',
	component: Chat,
	decorators: [withLayout, withRoom],
	args: { placeholder: 'Enter a message...' },
} satisfies Meta<typeof Chat>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLinkFormatter: Story = {
	args: { messageFormatter: formatChatMessageLinks },
};
