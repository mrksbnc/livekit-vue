import { flushPromises, mount } from '@vue/test-utils';
import type { LocalVideoTrack, Track, TrackProcessor } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import BackgroundEffectSelect from './BackgroundEffectSelect.vue';
import * as background from './index.ts';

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

const warmUp = vi.hoisted(() => ({ calls: 0 }));

vi.mock('#/internal/background-warm-up.ts', () => ({
	warmUpBackgroundEffect: () => {
		warmUp.calls += 1;

		return Promise.resolve(true);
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
		warmUp.calls = 0;
	});

	it('lists the blur levels and the images in two groups', () => {
		const wrapper = mount(BackgroundEffectSelect, {
			props: { track: fakeTrack(), images: IMAGES },
		});
		const buttons = wrapper.findAll('button');

		const groups = wrapper.findAll('.lk-background-effect-group');

		expect(groups.map((group) => group.find('.lk-background-effect-group-heading').text())).toEqual(
			['Blur', 'Backgrounds'],
		);
		expect(
			groups.map((group) =>
				group.findAll('button').map((button) => button.attributes('aria-label')),
			),
		).toEqual([
			['No effect', 'Slight blur', 'Blur'],
			['Office', 'Beach'],
		]);
		expect(groups[1]?.find('input[type="file"]').exists()).toBe(true);
		expect(buttons[4]?.attributes('style')).toContain('/beach-small.jpg');
		expect(wrapper.find('[data-lk-active="true"]').text()).toBe('');
		expect(wrapper.find('[data-lk-active="true"] button').attributes('aria-label')).toBe(
			'No effect',
		);
	});

	it('applies the chosen effect and updates the model', async () => {
		const wrapper = mount(BackgroundEffectSelect, {
			props: { track: fakeTrack(), images: IMAGES },
		});

		await wrapper.findAll('button')[3]?.trigger('click');
		await flushPromises();

		expect(processors.created).toEqual([{ mode: 'virtual-background', imagePath: '/office.jpg' }]);
		expect(wrapper.emitted('update:effect')).toEqual([
			[{ mode: 'image', imageUrl: '/office.jpg' }],
		]);
		expect(wrapper.find('[data-lk-active="true"] button').attributes('aria-label')).toBe('Office');
	});

	it('applies a light or a strong blur, and marks the level that is on', async () => {
		const track = fakeTrack();
		const switchTo = vi.fn(() => Promise.resolve());
		const wrapper = mount(BackgroundEffectSelect, {
			props: {
				track,
				'onUpdate:effect': (effect: background.BackgroundEffect) => wrapper.setProps({ effect }),
			},
		});
		const active = (): string | undefined =>
			wrapper.find('[data-lk-active="true"] button').attributes('aria-label');

		await wrapper.find('button[aria-label="Slight blur"]').trigger('click');
		await flushPromises();

		expect(processors.created).toEqual([
			{ mode: 'background-blur', blurRadius: background.LIGHT_BLUR_RADIUS },
		]);
		expect(active()).toBe('Slight blur');

		Object.assign(track.getProcessor() ?? {}, { switchTo });
		await wrapper.find('button[aria-label="Blur"]').trigger('click');
		await flushPromises();

		expect(switchTo).toHaveBeenCalledWith({
			mode: 'background-blur',
			blurRadius: background.DEFAULT_BLUR_RADIUS,
		});
		expect(active()).toBe('Blur');
	});

	it('shows three dots on the chosen effect until the camera has it', async () => {
		const track = fakeTrack();
		let applied!: () => void;

		// The processor takes a while to start, as the first effect of a page does.
		track.setProcessor = () =>
			new Promise<void>((resolve) => {
				applied = resolve;
			});

		const wrapper = mount(BackgroundEffectSelect, { props: { track } });
		await flushPromises();

		expect(wrapper.find('.lk-loading-dots').exists()).toBe(false);
		expect(wrapper.attributes('aria-busy')).toBe('false');

		await wrapper.find('button[aria-label="Blur"]').trigger('click');
		await flushPromises();

		const chosen = wrapper.find('button[aria-label="Blur"]');

		expect(wrapper.findAll('.lk-loading-dots')).toHaveLength(1);
		expect(chosen.find('.lk-loading-dots').exists()).toBe(true);
		expect(chosen.attributes('data-lk-pending')).toBe('true');
		expect(wrapper.attributes('aria-busy')).toBe('true');
		// A screen reader hears what the dots show.
		expect(wrapper.get('[role="status"]').text()).toBe('Applying the effect');

		applied();
		await flushPromises();

		expect(wrapper.find('.lk-loading-dots').exists()).toBe(false);
		expect(chosen.attributes('data-lk-pending')).toBe('false');
		expect(wrapper.attributes('aria-busy')).toBe('false');
		expect(wrapper.get('[role="status"]').text()).toBe('');
	});

	it('tells a custom option that its effect is pending', async () => {
		const track = fakeTrack();

		track.setProcessor = () => new Promise<void>(() => {});

		const wrapper = mount(BackgroundEffectSelect, {
			props: { track },
			slots: {
				option: `<template #option="{ label, pending, select }">
					<button :data-pending="pending" @click="select">{{ label }}</button>
				</template>`,
			},
		});

		await wrapper.findAll('button')[2]?.trigger('click');
		await flushPromises();

		expect(wrapper.findAll('button').map((button) => button.attributes('data-pending'))).toEqual([
			'false',
			'false',
			'true',
		]);
	});

	it('prepares the effect when the pointer or the focus first enters the menu', async () => {
		const wrapper = mount(BackgroundEffectSelect, { props: { track: fakeTrack() } });

		await wrapper.trigger('pointerenter');
		await wrapper.trigger('focusin');
		await wrapper.trigger('pointerenter');

		expect(warmUp.calls).toBe(2);
	});

	it('prepares nothing before a track exists', async () => {
		const wrapper = mount(BackgroundEffectSelect);

		await wrapper.trigger('pointerenter');

		expect(warmUp.calls).toBe(0);
	});

	it('treats a blur without a radius as the strong blur', () => {
		const wrapper = mount(BackgroundEffectSelect, {
			props: { track: fakeTrack(), effect: { mode: 'blur' } },
		});

		expect(wrapper.find('[data-lk-active="true"] button').attributes('aria-label')).toBe('Blur');
	});

	it('leaves out the images group without images or an upload', () => {
		const wrapper = mount(BackgroundEffectSelect, {
			props: { track: fakeTrack(), allowUpload: false },
		});

		expect(wrapper.findAll('.lk-background-effect-group')).toHaveLength(1);
	});

	it('disables the options until a track exists', () => {
		const wrapper = mount(BackgroundEffectSelect);

		expect(wrapper.findAll('button').every((button) => button.element.disabled)).toBe(true);
	});

	it('explains when the browser has no support', () => {
		processors.supported = false;
		const wrapper = mount(BackgroundEffectSelect, { props: { track: fakeTrack() } });

		expect(wrapper.find('.lk-background-effect-options').exists()).toBe(false);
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

		expect(wrapper.findAll('a').map((link) => link.text())).toEqual([
			'No effect',
			'Slight blur',
			'Blur',
		]);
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
		expect(background.BACKGROUND_EFFECT_GROUP.IMAGES).toBe('images');
	});
});
