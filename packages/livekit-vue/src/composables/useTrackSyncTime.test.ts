import * as componentsCore from '@livekit/components-core';
import type { TrackReference } from '@livekit/components-core';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, shallowRef } from 'vue';

import { useTrackSyncTime } from '#/composables/useTrackSyncTime.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, trackSyncTimeObserver: vi.fn() };
});

describe('useTrackSyncTime', () => {
	const track = { rtpTimestamp: 900 };
	const trackRef = { publication: { track } } as unknown as TrackReference;
	let subject: Subject<number>;

	beforeEach(() => {
		subject = new Subject();
		track.rtpTimestamp = 900;
		vi.mocked(componentsCore.trackSyncTimeObserver).mockReturnValue(subject);
	});

	it('starts with the current time and the RTP timestamp of the track', () => {
		const { result } = runInScope(() => useTrackSyncTime({ trackRef }));

		expect(result.data.value.rtpTimestamp).toBe(900);
		expect(result.data.value.timestamp).toBeGreaterThan(0);
	});

	it('updates the timestamps when the observer emits', () => {
		const { result } = runInScope(() => useTrackSyncTime({ trackRef }));

		track.rtpTimestamp = 1800;
		subject.next(42);

		expect(result.data.value).toEqual({ timestamp: 42, rtpTimestamp: 1800 });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('follows a track that arrives later, from the time that it arrives', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(1000);

		const late = shallowRef<TrackReference | undefined>(undefined);
		const { result } = runInScope(() =>
			useTrackSyncTime({
				get trackRef() {
					return late.value;
				},
			}),
		);

		expect(result.data.value).toEqual({ timestamp: 1000, rtpTimestamp: undefined });

		vi.setSystemTime(5000);
		late.value = trackRef;
		await nextTick();

		expect(componentsCore.trackSyncTimeObserver).toHaveBeenCalledWith(track);
		expect(result.data.value).toEqual({ timestamp: 5000, rtpTimestamp: 900 });

		subject.next(42);

		expect(result.data.value).toEqual({ timestamp: 42, rtpTimestamp: 900 });
	});

	it('does not observe without a track', async () => {
		const { result } = runInScope(() => useTrackSyncTime({ trackRef: undefined }));

		await nextTick();

		expect(componentsCore.trackSyncTimeObserver).not.toHaveBeenCalled();
		expect(result.data.value.rtpTimestamp).toBeUndefined();
	});

	it('logs when the observer cannot be created', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		vi.mocked(componentsCore.trackSyncTimeObserver).mockImplementation(() => {
			throw new Error('unsupported');
		});

		runInScope(() => useTrackSyncTime({ trackRef }));

		expect(logSpy).toHaveBeenCalledWith(
			'Failed to create track sync time observer:',
			expect.any(Error),
		);
	});

	it('logs when the observer fails or cannot be subscribed to', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		runInScope(() => useTrackSyncTime({ trackRef }));
		subject.error(new Error('failed'));

		expect(logSpy).toHaveBeenCalledWith(
			'Error in track sync time subscription:',
			expect.any(Error),
		);

		vi.mocked(componentsCore.trackSyncTimeObserver).mockReturnValue({
			subscribe: () => {
				throw new Error('broken');
			},
		} as never);

		runInScope(() => useTrackSyncTime({ trackRef }));

		expect(logSpy).toHaveBeenCalledWith(
			'Failed to subscribe to track sync time:',
			expect.any(Error),
		);
	});

	it('unsubscribes when its scope stops', () => {
		const { scope } = runInScope(() => useTrackSyncTime({ trackRef }));

		scope.stop();

		expect(subject.observed).toBe(false);
	});
});
