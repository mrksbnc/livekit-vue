import type { LocalVideoTrack, Track, TrackProcessor } from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { effectScope, nextTick, ref, shallowRef, type EffectScope } from 'vue';

import { warmUpBackgroundEffect } from '#/internal/background-warm-up.ts';

import {
	BACKGROUND_PROCESSOR_NAME,
	BACKGROUND_PROCESSOR_RELEASE_MILLISECONDS,
	DEFAULT_BLUR_RADIUS,
	useBackgroundEffect,
	type BackgroundEffect,
	type UseBackgroundEffect,
	type UseBackgroundEffectProps,
} from './useBackgroundEffect.ts';

interface FakeProcessor {
	readonly name: string;
	readonly options: unknown;
	mode: string;
	readonly switchTo: Mock<(options: { mode: string }) => Promise<void>>;
}

interface FakeTrack {
	readonly track: LocalVideoTrack;
	readonly setProcessor: Mock<(processor: TrackProcessor<Track.Kind.Video>) => Promise<void>>;
	readonly stopProcessor: Mock<() => Promise<void>>;
	processor: TrackProcessor<Track.Kind.Video> | undefined;
}

const processors = vi.hoisted(() => ({
	supported: true,
	created: [] as FakeProcessor[],
}));

vi.mock('@livekit/track-processors', () => ({
	supportsBackgroundProcessors: () => processors.supported,
	BackgroundProcessor: (options: { mode: string }, name: string) => {
		const processor: FakeProcessor = {
			name,
			options,
			mode: options.mode,
			switchTo: vi.fn((next: { mode: string }) => {
				processor.mode = next.mode;

				return Promise.resolve();
			}),
		};
		processors.created.push(processor);

		return processor;
	},
}));

vi.mock('#/internal/background-warm-up.ts', () => ({
	warmUpBackgroundEffect: vi.fn(() => Promise.resolve(true)),
}));

function fakeTrack(): FakeTrack {
	const fake = { processor: undefined } as FakeTrack;
	const setProcessor = vi.fn((processor: TrackProcessor<Track.Kind.Video>) => {
		fake.processor = processor;

		return Promise.resolve();
	});
	const stopProcessor = vi.fn(() => {
		fake.processor = undefined;

		return Promise.resolve();
	});
	const track = {
		setProcessor,
		stopProcessor,
		getProcessor: () => fake.processor,
	} as unknown as LocalVideoTrack;
	Object.assign(fake, { track, setProcessor, stopProcessor });

	return fake;
}

let scope: EffectScope | undefined;

function setup(props: UseBackgroundEffectProps): UseBackgroundEffect {
	scope = effectScope();

	return scope.run(() => useBackgroundEffect(props))!;
}

async function settle(): Promise<void> {
	await nextTick();
	await new Promise((resolve) => {
		setTimeout(resolve, 0);
	});
}

describe('useBackgroundEffect', () => {
	beforeEach(() => {
		processors.supported = true;
		processors.created.length = 0;
	});

	afterEach(() => {
		scope?.stop();
		vi.useRealTimers();
		vi.mocked(warmUpBackgroundEffect).mockClear();
	});

	it('starts with no effect and leaves the track alone', async () => {
		const fake = fakeTrack();
		const background = setup({ track: fake.track });
		await settle();

		expect(background.effect.value).toEqual({ mode: 'none' });
		expect(background.isSupported).toBe(true);
		expect(fake.setProcessor).not.toHaveBeenCalled();
		expect(fake.stopProcessor).not.toHaveBeenCalled();
	});

	it('attaches a blur processor with the default radius', async () => {
		const fake = fakeTrack();
		const background = setup({ track: fake.track });

		const applied = background.setEffect({ mode: 'blur' });
		expect(background.isPending.value).toBe(true);
		await applied;

		expect(processors.created).toHaveLength(1);
		expect(processors.created[0]?.name).toBe(BACKGROUND_PROCESSOR_NAME);
		expect(processors.created[0]?.options).toEqual({
			mode: 'background-blur',
			blurRadius: DEFAULT_BLUR_RADIUS,
		});
		expect(fake.setProcessor).toHaveBeenCalledExactlyOnceWith(processors.created[0]);
		expect(background.isPending.value).toBe(false);
	});

	it('passes the processor options and the blur radius', async () => {
		const fake = fakeTrack();
		const background = setup({
			track: fake.track,
			blurRadius: 4,
			processorOptions: { assetPaths: { modelAssetPath: '/model.tflite' } },
		});

		await background.setEffect({ mode: 'blur' });

		expect(processors.created[0]?.options).toEqual({
			mode: 'background-blur',
			blurRadius: 4,
			assetPaths: { modelAssetPath: '/model.tflite' },
		});
	});

	it('switches the attached processor between blur and an image', async () => {
		const fake = fakeTrack();
		const background = setup({ track: fake.track });
		await background.setEffect({ mode: 'blur', radius: 12 });

		await background.setEffect({ mode: 'image', imageUrl: '/office.jpg' });
		await background.setEffect({ mode: 'blur', radius: 6 });

		expect(processors.created).toHaveLength(1);
		expect(fake.setProcessor).toHaveBeenCalledOnce();
		expect(processors.created[0]?.switchTo.mock.calls).toEqual([
			[{ mode: 'virtual-background', imagePath: '/office.jpg' }],
			[{ mode: 'background-blur', blurRadius: 6 }],
		]);
	});

	it('turns the processor off when the effect is removed, and removes it later', async () => {
		vi.useFakeTimers();
		const fake = fakeTrack();
		const background = setup({ track: fake.track });
		await background.setEffect({ mode: 'blur' });

		await background.setEffect({ mode: 'none' });

		// To stop a processor blocks the page for a moment, so it only passes the frames on at first.
		expect(processors.created[0]?.switchTo).toHaveBeenLastCalledWith({ mode: 'disabled' });
		expect(fake.stopProcessor).not.toHaveBeenCalled();

		await vi.advanceTimersByTimeAsync(BACKGROUND_PROCESSOR_RELEASE_MILLISECONDS);

		expect(fake.stopProcessor).toHaveBeenCalledOnce();
		expect(fake.processor).toBeUndefined();
	});

	it('keeps the processor when an effect starts again before it is removed', async () => {
		vi.useFakeTimers();
		const fake = fakeTrack();
		const background = setup({ track: fake.track });
		await background.setEffect({ mode: 'blur' });
		await background.setEffect({ mode: 'none' });

		await background.setEffect({ mode: 'blur', radius: 6 });
		await vi.advanceTimersByTimeAsync(BACKGROUND_PROCESSOR_RELEASE_MILLISECONDS);

		expect(processors.created).toHaveLength(1);
		expect(fake.setProcessor).toHaveBeenCalledOnce();
		expect(fake.stopProcessor).not.toHaveBeenCalled();
		expect(processors.created[0]?.switchTo).toHaveBeenLastCalledWith({
			mode: 'background-blur',
			blurRadius: 6,
		});
	});

	it('waits for the warm-up before it attaches the first processor', async () => {
		let finish: ((done: boolean) => void) | undefined;
		vi.mocked(warmUpBackgroundEffect).mockReturnValueOnce(
			new Promise<boolean>((resolve) => {
				finish = resolve;
			}),
		);
		const fake = fakeTrack();
		const processorOptions = { assetPaths: { modelAssetPath: '/model.tflite' } };
		const background = setup({ track: fake.track, processorOptions });

		const applied = background.setEffect({ mode: 'blur' });
		await settle();

		// The camera keeps the picture it has, and the menu shows that the effect is on its way.
		expect(warmUpBackgroundEffect).toHaveBeenCalledExactlyOnceWith(processorOptions);
		expect(fake.setProcessor).not.toHaveBeenCalled();
		expect(background.isPending.value).toBe(true);

		finish?.(true);
		await applied;

		expect(fake.setProcessor).toHaveBeenCalledOnce();
		expect(background.isPending.value).toBe(false);
	});

	it('attaches the processor when the warm-up did not work', async () => {
		vi.mocked(warmUpBackgroundEffect).mockResolvedValueOnce(false);
		const fake = fakeTrack();
		const background = setup({ track: fake.track });

		await background.setEffect({ mode: 'blur' });

		expect(fake.setProcessor).toHaveBeenCalledOnce();
		expect(background.error.value).toBeUndefined();
	});

	it('starts the warm-up on request, and not at all when it is turned off', async () => {
		const background = setup({ track: fakeTrack().track });

		await background.prepare();
		expect(warmUpBackgroundEffect).toHaveBeenCalledOnce();

		scope?.stop();
		vi.mocked(warmUpBackgroundEffect).mockClear();
		const fake = fakeTrack();
		const withoutWarmUp = setup({ track: fake.track, warmUp: false });

		await withoutWarmUp.prepare();
		await withoutWarmUp.setEffect({ mode: 'blur' });

		expect(warmUpBackgroundEffect).not.toHaveBeenCalled();
		expect(fake.setProcessor).toHaveBeenCalledOnce();
	});

	it('leaves a processor it did not attach alone', async () => {
		const fake = fakeTrack();
		const custom = { name: 'custom' } as TrackProcessor<Track.Kind.Video>;
		fake.processor = custom;
		const background = setup({ track: fake.track });

		await background.setEffect({ mode: 'none' });

		expect(fake.stopProcessor).not.toHaveBeenCalled();
		expect(fake.processor).toBe(custom);
	});

	it('applies the effect to a track that is published later', async () => {
		const track = shallowRef<LocalVideoTrack | undefined>();
		const background = setup({ track });
		await background.setEffect({ mode: 'image', imageUrl: '/beach.jpg' });
		expect(processors.created).toHaveLength(0);

		const fake = fakeTrack();
		track.value = fake.track;
		await settle();

		expect(fake.setProcessor).toHaveBeenCalledOnce();
		expect(processors.created[0]?.options).toEqual({
			mode: 'virtual-background',
			imagePath: '/beach.jpg',
		});
	});

	it('follows an effect ref the caller owns', async () => {
		const fake = fakeTrack();
		const effect = ref<BackgroundEffect>({ mode: 'none' });
		setup({ track: fake.track, effect });

		effect.value = { mode: 'blur' };
		await settle();

		expect(fake.setProcessor).toHaveBeenCalledOnce();
	});

	it('does nothing in a browser without support', async () => {
		processors.supported = false;
		const fake = fakeTrack();
		const background = setup({ track: fake.track });

		await background.setEffect({ mode: 'blur' });

		expect(background.isSupported).toBe(false);
		expect(background.effect.value).toEqual({ mode: 'blur' });
		expect(fake.setProcessor).not.toHaveBeenCalled();
		expect(background.isPending.value).toBe(false);
	});

	it('reports an error and recovers on the next effect', async () => {
		const fake = fakeTrack();
		fake.setProcessor.mockRejectedValueOnce(new Error('no WebGL'));
		const background = setup({ track: fake.track });

		await background.setEffect({ mode: 'blur' });
		expect(background.error.value?.message).toBe('no WebGL');
		expect(background.isPending.value).toBe(false);

		await background.setEffect({ mode: 'image', imageUrl: '/office.jpg' });
		expect(background.error.value).toBeUndefined();
		expect(fake.setProcessor).toHaveBeenCalledTimes(2);
	});
});
