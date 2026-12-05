import * as componentsCore from '@livekit/components-core';
import type { TrackReference } from '@livekit/components-core';
import * as livekitClient from 'livekit-client';
import { Track, type LocalAudioTrack } from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, shallowRef } from 'vue';

import {
	useAudioWaveform,
	useMultibandTrackVolume,
	useTrackVolume,
} from '#/composables/useTrackVolume.ts';

import { runInScope } from '../../test/scope.ts';

vi.mock('livekit-client', async (importOriginal) => {
	const actual = await importOriginal<typeof livekitClient>();

	return { ...actual, createAudioAnalyser: vi.fn() };
});

function audioTrack(kind: Track.Kind = Track.Kind.Audio): LocalAudioTrack {
	const track: unknown = Object.assign(Object.create(Track.prototype), {
		kind,
		mediaStream: {},
	});

	return track as LocalAudioTrack;
}

function trackReference(track: LocalAudioTrack): TrackReference {
	return {
		participant: {},
		source: Track.Source.Microphone,
		publication: { track },
	} as unknown as TrackReference;
}

interface AnalyserMock {
	readonly frequencyBinCount: number;
	readonly getByteFrequencyData: (data: Uint8Array) => void;
	readonly getFloatFrequencyData: (data: Float32Array) => void;
	readonly getFloatTimeDomainData: (data: Float32Array) => void;
}

describe('the track volume composables', () => {
	const cleanup = vi.fn(async () => {});
	const analyser: AnalyserMock = {
		frequencyBinCount: 8,
		getByteFrequencyData: (data) => data.fill(255),
		getFloatFrequencyData: (data) => data.fill(-10),
		getFloatTimeDomainData: (data) => data.fill(0.25),
	};

	beforeEach(() => {
		vi.useFakeTimers();
		cleanup.mockClear();
		vi.mocked(livekitClient.createAudioAnalyser).mockReturnValue({
			analyser,
			cleanup,
		} as never);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe('useTrackVolume', () => {
		it('measures the volume of a track', () => {
			const track = audioTrack();
			const { result } = runInScope(() =>
				useTrackVolume({ trackOrTrackReference: track, options: { fftSize: 32 } }),
			);

			expect(result.volume.value).toBe(0);

			vi.advanceTimersByTime(50);

			expect(livekitClient.createAudioAnalyser).toHaveBeenCalledWith(track, { fftSize: 32 });
			expect(result.volume.value).toBe(1);
		});

		it('measures the track of a track reference', () => {
			const track = audioTrack();

			runInScope(() => useTrackVolume({ trackOrTrackReference: trackReference(track) }));

			expect(livekitClient.createAudioAnalyser).toHaveBeenCalledWith(track, undefined);
		});

		it('does nothing without a track', () => {
			const { result } = runInScope(() => useTrackVolume({}));

			vi.advanceTimersByTime(50);

			expect(livekitClient.createAudioAnalyser).not.toHaveBeenCalled();
			expect(result.volume.value).toBe(0);
		});

		it('closes the analyser when the track changes', async () => {
			const track = shallowRef<LocalAudioTrack | undefined>(audioTrack());

			runInScope(() => useTrackVolume({ trackOrTrackReference: track }));

			track.value = undefined;
			await nextTick();

			expect(cleanup).toHaveBeenCalledTimes(1);
		});

		it('logs when the analyser cannot start or close', async () => {
			const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

			vi.mocked(livekitClient.createAudioAnalyser).mockImplementationOnce(() => {
				throw new Error('no audio context');
			});

			runInScope(() => useTrackVolume({ trackOrTrackReference: audioTrack() }));

			expect(logSpy).toHaveBeenCalledWith('Error setting up audio analyzer:', expect.any(Error));

			cleanup.mockRejectedValueOnce(new Error('closed'));

			const { scope } = runInScope(() => useTrackVolume({ trackOrTrackReference: audioTrack() }));

			scope.stop();
			await vi.waitFor(() => {
				expect(logSpy).toHaveBeenCalledWith('Error closing the audio analyser:', expect.any(Error));
			});
		});
	});

	describe('useMultibandTrackVolume', () => {
		it('starts with silent bands', () => {
			const { result } = runInScope(() => useMultibandTrackVolume({}));

			expect(result.frequencyBands.value).toEqual([0, 0, 0, 0, 0]);
		});

		it('splits the frequencies into bands', () => {
			const { result } = runInScope(() =>
				useMultibandTrackVolume({
					trackOrTrackReference: trackReference(audioTrack()),
					options: { bands: 2, loPass: 0, hiPass: 8, updateInterval: 10 },
				}),
			);

			vi.advanceTimersByTime(10);

			expect(result.frequencyBands.value).toHaveLength(2);

			for (const band of result.frequencyBands.value) {
				expect(band).toBeCloseTo(Math.sqrt(0.9));
			}
		});

		it('ignores a track that is not audio', () => {
			runInScope(() =>
				useMultibandTrackVolume({ trackOrTrackReference: audioTrack(Track.Kind.Video) }),
			);

			expect(livekitClient.createAudioAnalyser).not.toHaveBeenCalled();
		});

		it('logs when the analyser cannot start', () => {
			const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

			vi.mocked(livekitClient.createAudioAnalyser).mockImplementationOnce(() => {
				throw new Error('no audio context');
			});

			runInScope(() => useMultibandTrackVolume({ trackOrTrackReference: audioTrack() }));

			expect(logSpy).toHaveBeenCalledWith(
				'Error setting up multiband audio analyzer:',
				expect.any(Error),
			);
		});

		it('stops measuring when its scope stops', () => {
			const { scope } = runInScope(() =>
				useMultibandTrackVolume({ trackOrTrackReference: audioTrack() }),
			);

			scope.stop();

			expect(cleanup).toHaveBeenCalledTimes(1);
		});
	});

	describe('useAudioWaveform', () => {
		it('draws bars from the waveform of the track', () => {
			const track = audioTrack();
			const { result } = runInScope(() =>
				useAudioWaveform({
					trackOrTrackReference: track,
					options: { barCount: 4, volMultiplier: 2, updateInterval: 20 },
				}),
			);

			expect(livekitClient.createAudioAnalyser).toHaveBeenCalledWith(track, { fftSize: 32 });

			vi.advanceTimersByTime(100);

			expect(result.bars.value).toHaveLength(4);

			for (const bar of result.bars.value) {
				expect(bar).toBeCloseTo(1);
			}
		});

		it('rounds the FFT size up to a power of two', () => {
			runInScope(() =>
				useAudioWaveform({ trackOrTrackReference: audioTrack(), options: { barCount: 120 } }),
			);

			expect(livekitClient.createAudioAnalyser).toHaveBeenCalledWith(expect.anything(), {
				fftSize: 128,
			});
		});

		it('has no bars without a track', () => {
			const { result } = runInScope(() => useAudioWaveform({}));

			vi.advanceTimersByTime(100);

			expect(result.bars.value).toEqual([]);
		});

		it('logs when the analyser cannot start', () => {
			const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

			vi.mocked(livekitClient.createAudioAnalyser).mockImplementationOnce(() => {
				throw new Error('no audio context');
			});

			runInScope(() => useAudioWaveform({ trackOrTrackReference: audioTrack() }));

			expect(logSpy).toHaveBeenCalledWith(
				'Error setting up audio waveform analyzer:',
				expect.any(Error),
			);
		});

		it('stops drawing when its scope stops', () => {
			const { result, scope } = runInScope(() =>
				useAudioWaveform({
					trackOrTrackReference: audioTrack(),
					options: { barCount: 4, updateInterval: 20 },
				}),
			);

			scope.stop();
			vi.advanceTimersByTime(100);

			expect(cleanup).toHaveBeenCalledTimes(1);
			expect(result.bars.value).toEqual([]);
		});
	});
});
