import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { computed, h } from 'vue';

import { withLayout, withRoom, withStage } from '#stories/support/decorators';
import { useCameraTracks } from '#stories/support/tracks';
import { CarouselLayout, FocusLayout, FocusLayoutContainer } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Layout/FocusLayoutContainer',
	component: FocusLayoutContainer,
	decorators: [withStage, withLayout, withRoom],
	parameters: { layout: 'fullscreen' },
	argTypes: {
		size: { description: 'The size of the content.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'The layout, usually a `CarouselLayout` and a `FocusLayout`.',
			control: false,
		},
	},
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();
			const focused = computed(() => {
				return tracks.value[0];
			});
			const others = computed(() => {
				return tracks.value.slice(1);
			});

			return () =>
				h(FocusLayoutContainer, args, {
					default: () => [
						h(CarouselLayout, { tracks: others.value }),
						focused.value === undefined ? null : h(FocusLayout, { trackRef: focused.value }),
					],
				});
		},
	}),
} satisfies Meta<typeof FocusLayoutContainer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One focused tile and a carousel with the others. */
export const Default: Story = {};
