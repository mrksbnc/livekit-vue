import { flushPromises, mount } from '@vue/test-utils';
import type { LocalVideoTrack, Track, TrackProcessor } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import BackgroundEffectSelect from './BackgroundEffectSelect.vue';
import * as background from './index';

const processors = vi.hoisted(() => ({
	supported: true,
	created: [] as unknown[],
}));

vi.mock('@livekit/track-processors', () => ({
	supportsBackgroundProcessors: () => processors.supported,
	BackgroundProcessor: (options: unknown, name: string) => {
		processors.created.push(options);

		return { name, switchTo: () => Promise.resolve() };
	},
}));

function fakeTrack(): LocalVideoTrack {
	let processor: TrackProcessor<Track.Kind.Video> | undefined;

	return {
		getProcessor: () => processor,
		setProcessor: (next: TrackProcessor<Track.Kind.Video>) => {
			processor = next;

			return Promise.resolve();
		},
		stopProcessor: () => {
			processor = undefined;

			return Promise.resolve();
		},
	} as unknown as LocalVideoTrack;
}

const IMAGES = [
	{ url: '/office.jpg', label: 'Office' },
	{ url: '/beach.jpg', label: 'Beach', thumbnailUrl: '/beach-small.jpg' },
];

describe('BackgroundEffectSelect', () => {
	beforeEach(() => {
		processors.supported = true;
		processors.created.length = 0;
	});

	it('lists no effect, blur and each image', () => {
		const wrapper = mount(BackgroundEffectSelect, {
			props: { track: fakeTrack(), images: IMAGES },
		});
		const buttons = wrapper.findAll('button');

		expect(buttons.map((button) => button.attributes('aria-label'))).toEqual([
			'No effect',
			'Blur',
			'Office',
			'Beach',
		]);
		expect(buttons[3]?.attributes('style')).toContain('/beach-small.jpg');
		expect(wrapper.find('[data-lk-active="true"]').text()).toBe('');
		expect(wrapper.find('[data-lk-active="true"] button').attributes('aria-label')).toBe(
			'No effect',
		);
	});

	it('applies the chosen effect and updates the model', async () => {
		const wrapper = mount(BackgroundEffectSelect, {
			props: { track: fakeTrack(), images: IMAGES },
		});

		await wrapper.findAll('button')[2]?.trigger('click');
		await flushPromises();

		expect(processors.created).toEqual([{ mode: 'virtual-background', imagePath: '/office.jpg' }]);
		expect(wrapper.emitted('update:effect')).toEqual([
			[{ mode: 'image', imageUrl: '/office.jpg' }],
		]);
		expect(wrapper.find('[data-lk-active="true"] button').attributes('aria-label')).toBe('Office');
	});

	it('disables the options until a track exists', () => {
		const wrapper = mount(BackgroundEffectSelect);

		expect(wrapper.findAll('button').every((button) => button.element.disabled)).toBe(true);
	});

	it('explains when the browser has no support', () => {
		processors.supported = false;
		const wrapper = mount(BackgroundEffectSelect, { props: { track: fakeTrack() } });

		expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
		expect(wrapper.text()).toContain("This browser can't apply background effects.");
	});

	it('renders custom options through the option slot', async () => {
		const wrapper = mount(BackgroundEffectSelect, {
			props: { track: fakeTrack() },
			slots: {
				option: `<template #option="{ label, active, select }">
					<a href="#" :data-active="active" @click.prevent="select">{{ label }}</a>
				</template>`,
			},
		});

		await wrapper.findAll('a')[1]?.trigger('click');
		await flushPromises();

		expect(wrapper.findAll('a').map((link) => link.text())).toEqual(['No effect', 'Blur']);
		expect(wrapper.findAll('a')[1]?.attributes('data-active')).toBe('true');
		expect(processors.created).toHaveLength(1);
	});

	it('is exported from the background entry', () => {
		expect(background.BackgroundEffectSelect).toBe(BackgroundEffectSelect);
		expect(typeof background.useBackgroundEffect).toBe('function');
		expect(background.BACKGROUND_EFFECT_MODE.BLUR).toBe('blur');
	});
});
