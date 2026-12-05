import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, waitFor } from 'storybook/test';
import { computed, h } from 'vue';

import { withLayout, withRoom, withStage } from '#stories/support/decorators.ts';
import { useCameraTracks } from '#stories/support/tracks.ts';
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

interface Areas {
	readonly carousel: DOMRect;
	readonly focused: DOMRect;
	readonly thumbnail: DOMRect;
}

function findAreas(canvasElement: HTMLElement): Areas {
	const carousel = canvasElement.querySelector('.lk-carousel');
	const focused = canvasElement.querySelector('.lk-focus-layout > .lk-participant-tile');
	const thumbnail = canvasElement.querySelector('.lk-carousel > .lk-participant-tile');

	if (carousel === null || focused === null || thumbnail === null) {
		throw new Error('The story has no focus layout.');
	}

	return {
		carousel: carousel.getBoundingClientRect(),
		focused: focused.getBoundingClientRect(),
		thumbnail: thumbnail.getBoundingClientRect(),
	};
}

/** One focused tile and a carousel with the others. */
export const Default: Story = {};

/** In an element that is higher than wide, the carousel is a row below the focused tile. */
export const Portrait: Story = {
	decorators: [
		() => ({
			template:
				'<div style="display: flex; block-size: 32rem; inline-size: 24rem; max-inline-size: 100%"><story /></div>',
		}),
	],
	play: async ({ canvasElement }) => {
		await waitFor(async () => {
			const { carousel, focused, thumbnail } = findAreas(canvasElement);

			await expect(carousel.top).toBeGreaterThanOrEqual(focused.bottom);
			await expect(thumbnail.width).toBeGreaterThan(160);
			await expect(thumbnail.height).toBeGreaterThan(100);
		});
	},
};

/** In a low element, such as on a landscape phone, the thumbnails keep a width for the names. */
export const Low: Story = {
	decorators: [
		() => ({
			template:
				'<div style="display: flex; block-size: 18rem; inline-size: 40rem; max-inline-size: 100%"><story /></div>',
		}),
	],
	play: async ({ canvasElement }) => {
		await waitFor(async () => {
			const { carousel, focused, thumbnail } = findAreas(canvasElement);

			await expect(carousel.right).toBeLessThanOrEqual(focused.left);
			await expect(thumbnail.width).toBeGreaterThan(160);
		});
	},
};
