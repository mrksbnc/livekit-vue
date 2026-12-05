import {
	LocalAudioTrack,
	type Track,
	type TrackProcessor,
	type TrackPublication,
} from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { effectScope, nextTick, type EffectScope } from 'vue';

import { useKrispNoiseFilter, type UseKrispNoiseFilter } from './useKrispNoiseFilter.ts';

interface FakeTrack {
	readonly track: LocalAudioTrack;
	readonly setProcessor: Mock;
	processor: TrackProcessor<Track.Kind.Audio> | undefined;
}

const krispMock = await vi.hoisted(async () => {
	const { shallowRef } = await import('vue');

	return {
		microphoneTrack: shallowRef<TrackPublication | undefined>(undefined),
		supported: true,
		enabled: false,
		setEnabled: vi.fn<(enable: boolean) => Promise<boolean | undefined>>(),
		factory: vi.fn(),
	};
});

vi.mock('./useLocalParticipant.ts', () => ({
	useLocalParticipant: () => ({ microphoneTrack: krispMock.microphoneTrack }),
}));

vi.mock('@livekit/krisp-noise-filter', () => ({
	isKrispNoiseFilterSupported: () => krispMock.supported,
	KrispNoiseFilter: (options: unknown) => {
		krispMock.factory(options);

		return {
			name: 'livekit-noise-filter',
			setEnabled: krispMock.setEnabled,
			isEnabled: () => krispMock.enabled,
		};
	},
}));

function fakeTrack(): FakeTrack {
	const fake = { processor: undefined } as FakeTrack;
	const track = Object.create(LocalAudioTrack.prototype) as LocalAudioTrack;
	const setProcessor = vi.fn((processor: TrackProcessor<Track.Kind.Audio>) => {
		fake.processor = processor;

		return Promise.resolve();
	});
	Object.assign(track, { setProcessor, getProcessor: () => fake.processor });
	Object.assign(fake, { track, setProcessor });

	return fake;
}

function publish(track: LocalAudioTrack): void {
	krispMock.microphoneTrack.value = { track } as unknown as TrackPublication;
}

let scope: EffectScope | undefined;

function setup(): UseKrispNoiseFilter {
	scope = effectScope();

	return scope.run(() => useKrispNoiseFilter({ filterOptions: { quality: 'low' } }))!;
}

async function settle(): Promise<void> {
	await nextTick();
	await new Promise((resolve) => {
		setTimeout(resolve, 0);
	});
}

describe('useKrispNoiseFilter', () => {
	beforeEach(() => {
		krispMock.microphoneTrack.value = undefined;
		krispMock.supported = true;
		krispMock.enabled = false;
		krispMock.setEnabled.mockReset().mockImplementation((enable) => {
			krispMock.enabled = enable;

			return Promise.resolve(enable);
		});
		krispMock.factory.mockReset();
	});

	afterEach(() => {
		scope?.stop();
	});

	it('attaches the processor to the microphone and enables it', async () => {
		const fake = fakeTrack();
		publish(fake.track);
		const filter = setup();

		await filter.setNoiseFilterEnabled(true);
		expect(filter.isNoiseFilterPending.value).toBe(true);
		await settle();

		expect(krispMock.factory).toHaveBeenCalledExactlyOnceWith({ quality: 'low' });
		expect(fake.setProcessor).toHaveBeenCalledExactlyOnceWith(filter.processor.value);
		expect(krispMock.setEnabled).toHaveBeenCalledWith(true);
		expect(filter.isNoiseFilterEnabled.value).toBe(true);
		expect(filter.isNoiseFilterPending.value).toBe(false);
	});

	it('toggles the attached processor instead of attaching it again', async () => {
		const fake = fakeTrack();
		publish(fake.track);
		const filter = setup();
		await filter.setNoiseFilterEnabled(true);
		await settle();

		await filter.setNoiseFilterEnabled(false);
		await settle();

		expect(fake.setProcessor).toHaveBeenCalledOnce();
		expect(krispMock.setEnabled).toHaveBeenLastCalledWith(false);
		expect(filter.isNoiseFilterEnabled.value).toBe(false);
		expect(filter.isNoiseFilterPending.value).toBe(false);
	});

	it('waits for a microphone track before attaching', async () => {
		const filter = setup();
		await filter.setNoiseFilterEnabled(true);
		await settle();
		expect(filter.isNoiseFilterEnabled.value).toBe(false);

		const fake = fakeTrack();
		publish(fake.track);
		await settle();

		expect(fake.setProcessor).toHaveBeenCalledOnce();
		expect(filter.isNoiseFilterEnabled.value).toBe(true);
	});

	it('stays off in a browser Krisp does not support', async () => {
		krispMock.supported = false;
		publish(fakeTrack().track);
		const filter = setup();

		await filter.setNoiseFilterEnabled(true);
		await settle();

		expect(filter.processor.value).toBeUndefined();
		expect(filter.isNoiseFilterEnabled.value).toBe(false);
		expect(filter.isNoiseFilterPending.value).toBe(false);
	});

	it('reports the filter off when attaching fails', async () => {
		const fake = fakeTrack();
		fake.setProcessor.mockRejectedValueOnce(new Error('no audio context'));
		publish(fake.track);
		const filter = setup();

		await filter.setNoiseFilterEnabled(true);
		await settle();

		expect(filter.isNoiseFilterEnabled.value).toBe(false);
		expect(filter.isNoiseFilterPending.value).toBe(false);
	});

	it('leaves a processor that is not Krisp alone', async () => {
		const fake = fakeTrack();
		const other = { name: 'background-blur' } as unknown as TrackProcessor<Track.Kind.Audio>;
		fake.processor = other;
		publish(fake.track);
		const filter = setup();

		await filter.setNoiseFilterEnabled(true);
		await settle();

		expect(fake.setProcessor).not.toHaveBeenCalled();
		expect(krispMock.setEnabled).not.toHaveBeenCalled();
		expect(filter.isNoiseFilterPending.value).toBe(false);
	});
});
