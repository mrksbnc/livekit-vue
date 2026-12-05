import { flushPromises } from '@vue/test-utils';
import type * as livekitClient from 'livekit-client';
import {
	createLocalTracks,
	Track,
	type AudioCaptureOptions,
	type LocalTrack,
	type VideoCaptureOptions,
} from 'livekit-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick, reactive } from 'vue';

import { usePreviewTracks } from '#/composables/usePreviewTracks.ts';

import { runInScope, stopScopes } from '../../test/scope.ts';

vi.mock('livekit-client', async (importOriginal) => {
	const actual = await importOriginal<typeof livekitClient>();

	return { ...actual, createLocalTracks: vi.fn() };
});

interface Options {
	audio?: boolean | AudioCaptureOptions;
	video?: boolean | VideoCaptureOptions;
	onError?: (error: Error) => void;
}

interface Attempt {
	readonly resolve: (tracks: LocalTrack[]) => void;
	readonly reject: (reason: unknown) => void;
}

function fakeTrack(kind: Track.Kind): LocalTrack {
	return { kind, stop: vi.fn() } as unknown as LocalTrack;
}

function microphoneAndCamera(): LocalTrack[] {
	return [fakeTrack(Track.Kind.Audio), fakeTrack(Track.Kind.Video)];
}

/** Each call to make tracks waits until the test settles it. The list has the calls in order. */
function holdAttempts(): Attempt[] {
	const attempts: Attempt[] = [];

	vi.mocked(createLocalTracks).mockImplementation(() => {
		return new Promise<LocalTrack[]>((resolve, reject) => {
			attempts.push({ resolve, reject });
		});
	});

	return attempts;
}

function processor(name: string): VideoCaptureOptions['processor'] {
	return { name } as VideoCaptureOptions['processor'];
}

describe('usePreviewTracks', () => {
	afterEach(() => {
		stopScopes();
		vi.mocked(createLocalTracks).mockReset();
	});

	it('makes a microphone and a camera track by default', async () => {
		const created = microphoneAndCamera();
		vi.mocked(createLocalTracks).mockResolvedValue(created);

		const { result } = runInScope(() => usePreviewTracks());

		expect(createLocalTracks).toHaveBeenCalledExactlyOnceWith({ audio: true, video: true });
		expect(result.isLoading.value).toBe(true);
		expect(result.tracks.value).toEqual([]);

		await flushPromises();

		expect(result.isLoading.value).toBe(false);
		expect(result.error.value).toBeNull();
		expect(result.tracks.value).toBe(created);
		expect(result.audioTrack.value).toBe(created[0]);
		expect(result.videoTrack.value).toBe(created[1]);
	});

	it('has no camera track when it made only a microphone track', async () => {
		const microphone = fakeTrack(Track.Kind.Audio);
		vi.mocked(createLocalTracks).mockResolvedValue([microphone]);

		const { result } = runInScope(() => usePreviewTracks({ video: false }));
		await flushPromises();

		expect(result.audioTrack.value).toBe(microphone);
		expect(result.videoTrack.value).toBeUndefined();
	});

	it('passes the capture options on', () => {
		holdAttempts();
		const audio: AudioCaptureOptions = { deviceId: 'mic-2', noiseSuppression: true };

		runInScope(() => usePreviewTracks({ audio, video: false }));

		expect(createLocalTracks).toHaveBeenCalledExactlyOnceWith({ audio, video: false });
	});

	it('makes no track when the microphone and the camera are off', async () => {
		const { result } = runInScope(() => usePreviewTracks({ audio: false, video: false }));
		await flushPromises();

		expect(createLocalTracks).not.toHaveBeenCalled();
		expect(result.isLoading.value).toBe(false);
		expect(result.tracks.value).toEqual([]);
	});

	it('stops its tracks and makes new ones when an option changes', async () => {
		const attempts = holdAttempts();
		const first = microphoneAndCamera();
		const second = [fakeTrack(Track.Kind.Audio)];
		const options = reactive<Options>({});
		const { result } = runInScope(() => usePreviewTracks(options));
		attempts[0]?.resolve(first);
		await flushPromises();

		options.video = false;
		await nextTick();

		expect(first[0]?.stop).toHaveBeenCalledOnce();
		expect(first[1]?.stop).toHaveBeenCalledOnce();
		expect(result.tracks.value).toEqual([]);
		expect(result.isLoading.value).toBe(true);
		expect(createLocalTracks).toHaveBeenLastCalledWith({ audio: true, video: false });

		attempts[1]?.resolve(second);
		await flushPromises();

		expect(result.tracks.value).toBe(second);
		expect(result.videoTrack.value).toBeUndefined();
		expect(result.isLoading.value).toBe(false);
	});

	it('stops its tracks and makes none when both are turned off', async () => {
		const first = microphoneAndCamera();
		vi.mocked(createLocalTracks).mockResolvedValue(first);
		const options = reactive<Options>({});
		const { result } = runInScope(() => usePreviewTracks(options));
		await flushPromises();

		options.audio = false;
		options.video = false;
		await flushPromises();

		expect(first[0]?.stop).toHaveBeenCalledOnce();
		expect(first[1]?.stop).toHaveBeenCalledOnce();
		expect(createLocalTracks).toHaveBeenCalledOnce();
		expect(result.tracks.value).toEqual([]);
		expect(result.isLoading.value).toBe(false);
	});

	it('keeps its tracks when an option gets a new object with the same content', async () => {
		const created = microphoneAndCamera();
		vi.mocked(createLocalTracks).mockResolvedValue(created);
		const options = reactive<Options>({ audio: { deviceId: 'mic-1' } });
		const { result } = runInScope(() => usePreviewTracks(options));
		await flushPromises();

		options.audio = { deviceId: 'mic-1' };
		await flushPromises();

		expect(createLocalTracks).toHaveBeenCalledOnce();
		expect(created[0]?.stop).not.toHaveBeenCalled();
		expect(result.tracks.value).toBe(created);
	});

	it('compares a processor by its name, because a processor has no content to compare', async () => {
		vi.mocked(createLocalTracks).mockImplementation(() => Promise.resolve(microphoneAndCamera()));
		const options = reactive<Options>({ video: { processor: processor('blur') } });
		runInScope(() => usePreviewTracks(options));
		await flushPromises();

		options.video = { processor: processor('blur') };
		await flushPromises();
		expect(createLocalTracks).toHaveBeenCalledOnce();

		options.video = { processor: processor('virtual-background') };
		await flushPromises();
		expect(createLocalTracks).toHaveBeenCalledTimes(2);
	});

	it('stops the tracks of an attempt that a newer one replaced', async () => {
		const attempts = holdAttempts();
		const late = microphoneAndCamera();
		const current = [fakeTrack(Track.Kind.Audio)];
		const options = reactive<Options>({});
		const { result } = runInScope(() => usePreviewTracks(options));

		options.video = false;
		await nextTick();
		expect(attempts).toHaveLength(2);

		attempts[0]?.resolve(late);
		await flushPromises();

		// The camera of the first attempt must not stay on, and the second attempt is still open.
		expect(late[0]?.stop).toHaveBeenCalledOnce();
		expect(late[1]?.stop).toHaveBeenCalledOnce();
		expect(result.tracks.value).toEqual([]);
		expect(result.isLoading.value).toBe(true);

		attempts[1]?.resolve(current);
		await flushPromises();

		expect(result.tracks.value).toBe(current);
		expect(current[0]?.stop).not.toHaveBeenCalled();
		expect(result.isLoading.value).toBe(false);
	});

	it('keeps the tracks of the newer attempt when the older one ends after it', async () => {
		const attempts = holdAttempts();
		const late = microphoneAndCamera();
		const current = [fakeTrack(Track.Kind.Audio)];
		const options = reactive<Options>({});
		const { result } = runInScope(() => usePreviewTracks(options));
		options.video = false;
		await nextTick();

		attempts[1]?.resolve(current);
		await flushPromises();
		attempts[0]?.resolve(late);
		await flushPromises();

		expect(result.tracks.value).toBe(current);
		expect(current[0]?.stop).not.toHaveBeenCalled();
		expect(late[1]?.stop).toHaveBeenCalledOnce();
		expect(result.isLoading.value).toBe(false);
	});

	it('ignores the error of an attempt that a newer one replaced', async () => {
		const attempts = holdAttempts();
		const onError = vi.fn();
		const options = reactive<Options>({ onError });
		const { result } = runInScope(() => usePreviewTracks(options));
		options.video = false;
		await nextTick();

		attempts[0]?.reject(new Error('NotReadableError'));
		await flushPromises();

		expect(result.error.value).toBeNull();
		expect(onError).not.toHaveBeenCalled();
		expect(result.isLoading.value).toBe(true);
	});

	it('stops the tracks that arrive after its scope ended', async () => {
		const attempts = holdAttempts();
		const late = microphoneAndCamera();
		const { result, scope } = runInScope(() => usePreviewTracks());

		scope.stop();
		attempts[0]?.resolve(late);
		await flushPromises();

		expect(late[0]?.stop).toHaveBeenCalledOnce();
		expect(late[1]?.stop).toHaveBeenCalledOnce();
		expect(result.tracks.value).toEqual([]);
	});

	it('stops its tracks when its scope ends', async () => {
		const created = microphoneAndCamera();
		vi.mocked(createLocalTracks).mockResolvedValue(created);
		const { result, scope } = runInScope(() => usePreviewTracks());
		await flushPromises();

		scope.stop();

		expect(created[0]?.stop).toHaveBeenCalledOnce();
		expect(created[1]?.stop).toHaveBeenCalledOnce();
		expect(result.tracks.value).toEqual([]);
	});

	it('has the error of the browser, and passes it to onError', async () => {
		const failure = new Error('NotAllowedError');
		const onError = vi.fn();
		vi.mocked(createLocalTracks).mockRejectedValue(failure);

		const { result } = runInScope(() => usePreviewTracks({ onError }));
		await flushPromises();

		expect(result.error.value).toBe(failure);
		expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
		expect(result.isLoading.value).toBe(false);
		expect(result.tracks.value).toEqual([]);
	});

	it('makes an error of a rejection that is none', async () => {
		vi.mocked(createLocalTracks).mockRejectedValue('denied');

		const { result } = runInScope(() => usePreviewTracks());
		await flushPromises();

		expect(result.error.value).toBeInstanceOf(Error);
		expect(result.error.value?.message).toBe('Unknown error creating local tracks');
	});

	it('clears the error when it tries again', async () => {
		const attempts = holdAttempts();
		const options = reactive<Options>({});
		const { result } = runInScope(() => usePreviewTracks(options));
		attempts[0]?.reject(new Error('NotFoundError'));
		await flushPromises();
		expect(result.error.value).not.toBeNull();

		options.video = false;
		await nextTick();

		expect(result.error.value).toBeNull();
		expect(result.isLoading.value).toBe(true);

		attempts[1]?.resolve([fakeTrack(Track.Kind.Audio)]);
		await flushPromises();

		expect(result.error.value).toBeNull();
		expect(result.audioTrack.value).toBeDefined();
	});
});
