import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withLayout, withRoom, withStage } from '#stories/support/decorators';
import { useCameraTracks } from '#stories/support/tracks';
import { CarouselLayout } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Layout/CarouselLayout',
	component: CarouselLayout,
	decorators: [withStage, withLayout, withRoom],
	parameters: { layout: 'fullscreen' },
	argTypes: {
		orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
	},
	args: { tracks: [], orientation: 'horizontal' },
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();

			return () => h(CarouselLayout, { ...args, tracks: tracks.value });
		},
	}),
} satisfies Meta<typeof CarouselLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const Vertical: Story = {
	args: { orientation: 'vertical' },
};
