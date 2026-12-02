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

	it('uses an uploaded image and lists it as an option', async () => {
		const createObjectURL = vi.fn(() => 'blob:custom');
		const revokeObjectURL = vi.fn();
		const original = { createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL };
		Object.assign(URL, { createObjectURL, revokeObjectURL });
		const wrapper = mount(BackgroundEffectSelect, {
			props: {
				track: fakeTrack(),
				images: IMAGES,
				'onUpdate:effect': (effect: background.BackgroundEffect) => wrapper.setProps({ effect }),
			},
		});
		const input = wrapper.find('input[type="file"]');
		const file = new File(['image'], 'desk.png', { type: 'image/png' });
		Object.defineProperty(input.element, 'files', { value: [file], configurable: true });

		await input.trigger('change');
		await flushPromises();

		expect(createObjectURL).toHaveBeenCalledWith(file);
		expect(wrapper.emitted('upload')).toEqual([[file]]);
		expect(wrapper.props('effect')).toEqual({ mode: 'image', imageUrl: 'blob:custom' });
		expect(wrapper.find('[data-lk-active="true"] button').attributes('aria-label')).toBe(
			'Your image',
		);

		await input.trigger('change');

		expect(revokeObjectURL).toHaveBeenCalledWith('blob:custom');
		Object.assign(URL, original);
	});

	it('hides the upload when allowUpload is false', () => {
		const wrapper = mount(BackgroundEffectSelect, {
			props: { track: fakeTrack(), allowUpload: false },
		});

		expect(wrapper.find('input[type="file"]').exists()).toBe(false);
	});

	it('disables the upload until a track exists', () => {
		const wrapper = mount(BackgroundEffectSelect);

		expect(wrapper.find('input[type="file"]').attributes('disabled')).toBeDefined();
	});

	it('is exported from the background entry', () => {
		expect(background.BackgroundEffectSelect).toBe(BackgroundEffectSelect);
		expect(typeof background.useBackgroundEffect).toBe('function');
		expect(background.BACKGROUND_EFFECT_MODE.BLUR).toBe('blur');
	});
});
