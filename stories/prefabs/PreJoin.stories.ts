import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';

import { PreJoin } from '@/components';

const meta = {
	title: 'Prefabs/PreJoin',
	component: PreJoin,
	args: {
		persistUserChoices: false,
		defaults: { username: '', audioEnabled: false, videoEnabled: false },
		joinLabel: 'Join room',
		micLabel: 'Microphone',
		camLabel: 'Camera',
		userLabel: 'Username',
		onSubmit: fn(),
		onError: fn(),
	},
} satisfies Meta<typeof PreJoin>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithUsername: Story = {
	args: {
		defaults: { username: 'Ada', audioEnabled: false, videoEnabled: false },
	},
};
