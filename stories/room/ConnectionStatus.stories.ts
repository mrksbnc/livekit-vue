import { withRoom } from '#stories/support/decorators';
import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { ConnectionStatus } from '@/components';

const meta = {
	title: 'Room/ConnectionStatus',
	component: ConnectionStatus,
	decorators: [withRoom],
} satisfies Meta<typeof ConnectionStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
