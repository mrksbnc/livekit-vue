import * as componentsCore from '@livekit/components-core';
import type { TrackReference } from '@livekit/components-core';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';

import { useTrackSyncTime } from '#/composables/useTrackSyncTime.ts';
import {
	useTrackTranscription,
	type TrackTranscriptionOptions,
} from '#/composables/useTrackTranscription.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, trackTranscriptionObserver: vi.fn() };
});

vi.mock('#/composables/useTrackSyncTime.ts', () => ({ useTrackSyncTime: vi.fn() }));

type Segment = Parameters<NonNullable<TrackTranscriptionOptions['onTranscription']>>[0][number];

function segment(id: string, text: string, final = true): Segment {
	return {
		id,
		text,
		final,
		language: 'en',
		startTime: 0,
		endTime: 0,
		firstReceivedTime: 0,
		lastReceivedTime: 0,
	};
}

describe('useTrackTranscription', () => {
	const publication = { trackSid: 'TR_1' };
	const trackRef = { publication } as unknown as TrackReference;
	let subject: Subject<[Segment[]]>;

	beforeEach(() => {
		subject = new Subject();
		vi.mocked(useTrackSyncTime).mockReturnValue({
			data: shallowRef({ timestamp: 1000, rtpTimestamp: 90_000 }),
		});
		vi.mocked(componentsCore.trackTranscriptionObserver).mockReturnValue(subject);
	});

	it('collects the segments of the track', () => {
		const onTranscription = vi.fn();
		const { result } = runInScope(() =>
			useTrackTranscription({ trackRef, options: { onTranscription } }),
		);

		subject.next([[segment('1', 'Hello')]]);
		subject.next([[segment('2', 'world')]]);

		expect(componentsCore.trackTranscriptionObserver).toHaveBeenCalledWith(publication);
		expect(onTranscription).toHaveBeenCalledTimes(2);
		expect(result.segments.value.map((item) => item.text)).toEqual(['Hello', 'world']);
	});

	it('gives the sync time the track reference that arrives after the setup', () => {
		const late = shallowRef<TrackReference | undefined>(undefined);

		runInScope(() =>
			useTrackTranscription({
				get trackRef() {
					return late.value;
				},
			}),
		);

		const syncTimeProps = vi.mocked(useTrackSyncTime).mock.lastCall?.[0];

		expect(syncTimeProps?.trackRef).toBeUndefined();

		late.value = trackRef;

		expect(syncTimeProps?.trackRef).toBe(trackRef);
	});

	it('replaces a segment that arrives again with the same id', () => {
		const { result } = runInScope(() => useTrackTranscription({ trackRef }));

		subject.next([[segment('1', 'Hel', false)]]);
		subject.next([[segment('1', 'Hello')]]);

		expect(result.segments.value.map((item) => item.text)).toEqual(['Hello']);
	});

	it('keeps only the newest segments of the buffer', () => {
		const { result } = runInScope(() =>
			useTrackTranscription({ trackRef, options: { bufferSize: 2 } }),
		);

		subject.next([[segment('1', 'a'), segment('2', 'b'), segment('3', 'c')]]);

		expect(result.segments.value.map((item) => item.text)).toEqual(['b', 'c']);
	});

	it('reads its options for each message', () => {
		const first = vi.fn();
		const second = vi.fn();
		const options = shallowRef<TrackTranscriptionOptions>({ onTranscription: first });
		const { result } = runInScope(() =>
			useTrackTranscription({
				trackRef,
				get options() {
					return options.value;
				},
			}),
		);

		subject.next([[segment('1', 'a'), segment('2', 'b')]]);
		options.value = { onTranscription: second, bufferSize: 1 };
		subject.next([[segment('3', 'c')]]);

		expect(first).toHaveBeenCalledOnce();
		expect(second).toHaveBeenCalledOnce();
		expect(result.segments.value.map((item) => item.text)).toEqual(['c']);
	});

	it('does not observe a track without a publication', () => {
		const { result } = runInScope(() => useTrackTranscription({ trackRef: undefined }));

		expect(componentsCore.trackTranscriptionObserver).not.toHaveBeenCalled();
		expect(result.segments.value).toEqual([]);
	});

	it('logs when a callback throws or the observer fails', () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		runInScope(() =>
			useTrackTranscription({
				trackRef,
				options: {
					onTranscription: () => {
						throw new Error('callback');
					},
				},
			}),
		);

		subject.next([[segment('1', 'Hello')]]);

		expect(logSpy).toHaveBeenCalledWith(
			'Error handling transcription segments:',
			expect.any(Error),
		);

		subject.error(new Error('failed'));

		expect(logSpy).toHaveBeenCalledWith(
			'Error in track transcription subscription:',
			expect.any(Error),
		);
	});

	it('unsubscribes when its scope stops', () => {
		const { scope } = runInScope(() => useTrackTranscription({ trackRef }));

		scope.stop();

		expect(subject.observed).toBe(false);
	});
});
