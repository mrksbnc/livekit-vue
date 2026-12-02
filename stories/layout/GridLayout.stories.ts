import { withLayout, withRoom, withStage } from '#stories/support/decorators';
import { useCameraTracks } from '#stories/support/tracks';
import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { GridLayout } from '@/components';

const meta = {
	title: 'Layout/GridLayout',
	component: GridLayout,
	decorators: [withStage, withLayout, withRoom],
	parameters: { layout: 'fullscreen' },
	args: { tracks: [] },
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();

			return () => h(GridLayout, { ...args, tracks: tracks.value });
		},
	}),
} satisfies Meta<typeof GridLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
