import {
	isTrackReference,
	log,
	type TrackReference,
	type TrackReferenceOrPlaceholder,
} from '@livekit/components-core';
import {
	createAudioAnalyser,
	Track,
	type AudioAnalyserOptions,
	type LocalAudioTrack,
	type RemoteAudioTrack,
} from 'livekit-client';
import { computed, ref, toValue, watch, watchEffect, type MaybeRef, type Ref } from 'vue';

export interface MultiBandTrackVolumeOptions {
	readonly bands?: number;
	readonly loPass?: number;
	readonly hiPass?: number;
	readonly updateInterval?: number;
	readonly analyserOptions?: AnalyserOptions;
}

export interface AudioWaveformOptions {
	readonly barCount?: number;
	readonly volMultiplier?: number;
	readonly updateInterval?: number;
}

export interface UseTrackVolume {
	readonly volume: Ref<number>;
}

export interface UseMultibandTrackVolume {
	readonly frequencyBands: Ref<number[]>;
}

export interface UseAudioWaveform {
	readonly bars: Ref<number[]>;
}

export interface UseTrackVolumeProps {
	readonly trackOrTrackReference?: MaybeRef<
		LocalAudioTrack | RemoteAudioTrack | TrackReference | undefined
	>;
	readonly options?: AudioAnalyserOptions;
}

export interface UseMultibandTrackVolumeProps {
	readonly trackOrTrackReference?: MaybeRef<
		LocalAudioTrack | RemoteAudioTrack | TrackReferenceOrPlaceholder | undefined
	>;
	readonly options?: MultiBandTrackVolumeOptions;
}

export interface UseAudioWaveformProps {
	readonly trackOrTrackReference?: MaybeRef<
		LocalAudioTrack | RemoteAudioTrack | TrackReferenceOrPlaceholder | undefined
	>;
	readonly options?: AudioWaveformOptions;
}

type AudioTrack = LocalAudioTrack | RemoteAudioTrack;

type AudioTrackInput = AudioTrack | TrackReferenceOrPlaceholder | undefined;

const MULTIBAND_DEFAULTS = {
	bands: 5,
	loPass: 100,
	hiPass: 600,
	updateInterval: 32,
	analyserOptions: { fftSize: 2048 },
} as const satisfies MultiBandTrackVolumeOptions;

const WAVEFORM_DEFAULTS = {
	barCount: 120,
	volMultiplier: 5,
	updateInterval: 20,
} as const satisfies AudioWaveformOptions;

const MIN_DB = -100;

const MAX_DB = -10;

const VOLUME_UPDATE_INTERVAL_MS = 1000 / 30;

function isAudioTrack(track: Track | undefined): track is AudioTrack {
	return track?.kind === Track.Kind.Audio;
}

function getAudioTrack(input: AudioTrackInput): AudioTrack | undefined {
	if (input === undefined) {
		return undefined;
	}

	const track = input instanceof Track ? input : input.publication?.track;

	return isAudioTrack(track) ? track : undefined;
}

function normalizeDb(value: number): number {
	return Math.sqrt(1 - (Math.max(MIN_DB, Math.min(MAX_DB, value)) * -1) / 100);
}

function normalizeFrequencies(frequencies: Float32Array): Float32Array<ArrayBuffer> {
	return frequencies.map((value) => (value === -Infinity ? 0 : normalizeDb(value)));
}

function getPow2Ceil(value: number): number {
	let remaining = value;
	let power = 2;

	while ((remaining >>= 1) > 0) {
		power <<= 1;
	}

	return power;
}

function getFFTSizeValue(value: number): number {
	if (value < 32) {
		return 32;
	}

	return getPow2Ceil(value);
}

function getSum(values: Float32Array): number {
	let sum = 0;

	for (const value of values) {
		sum += value;
	}

	return sum;
}

function filterData(audioData: Float32Array, numSamples: number): Float32Array {
	const blockSize = Math.floor(audioData.length / numSamples);
	const filteredData = new Float32Array(numSamples);

	for (let i = 0; i < numSamples; i++) {
		const blockStart = blockSize * i;
		let sum = 0;

		for (let j = 0; j < blockSize; j++) {
			sum += Math.abs(audioData[blockStart + j] ?? 0);
		}

		filteredData[i] = sum / blockSize;
	}

	return filteredData;
}

function getFrequencyBands(
	dataArray: Float32Array,
	opts: Required<MultiBandTrackVolumeOptions>,
): number[] {
	const normalizedFrequencies = normalizeFrequencies(dataArray.slice(opts.loPass, opts.hiPass));
	const chunkSize = Math.ceil(normalizedFrequencies.length / opts.bands);
	const chunks: number[] = [];

	for (let i = 0; i < opts.bands; i++) {
		chunks.push(
			getSum(normalizedFrequencies.slice(i * chunkSize, (i + 1) * chunkSize)) / chunkSize,
		);
	}

	return chunks;
}

function closeAnalyser(cleanup: () => Promise<void>): void {
	cleanup().catch((error: unknown) => {
		log.error('Error closing the audio analyser:', error);
	});
}

export function useTrackVolume(props: UseTrackVolumeProps): UseTrackVolume {
	const volume = ref<number>(0);

	const track = computed<AudioTrack | undefined>(() => {
		const input = toValue(props.trackOrTrackReference);

		if (input === undefined) {
			return undefined;
		}

		return isTrackReference(input) ? getAudioTrack(input) : input;
	});

	watchEffect((onCleanup) => {
		const currentTrack = track.value;

		if (currentTrack?.mediaStream === undefined) {
			return;
		}

		try {
			const { cleanup, analyser } = createAudioAnalyser(currentTrack, props.options);
			const dataArray = new Uint8Array(analyser.frequencyBinCount);

			const interval = setInterval(() => {
				analyser.getByteFrequencyData(dataArray);
				let sum = 0;

				for (const amplitude of dataArray) {
					sum += amplitude * amplitude;
				}

				volume.value = Math.sqrt(sum / dataArray.length) / 255;
			}, VOLUME_UPDATE_INTERVAL_MS);

			onCleanup(() => {
				closeAnalyser(cleanup);
				clearInterval(interval);
			});
		} catch (error) {
			log.error('Error setting up audio analyzer:', error);
		}
	});

	const result: UseTrackVolume = {
		volume,
	};

	return result;
}

export function useMultibandTrackVolume(
	props: UseMultibandTrackVolumeProps,
): UseMultibandTrackVolume {
	// The options are read when they are used, so that a change of them counts.
	const opts = computed<Required<MultiBandTrackVolumeOptions>>(() => {
		return { ...MULTIBAND_DEFAULTS, ...props.options };
	});
	// Each of the two starts the analyser again, so it is read on its own: another option that
	// changes leaves the analyser as it is.
	const analyserOptions = computed<AnalyserOptions>(() => opts.value.analyserOptions);
	const updateInterval = computed<number>(() => opts.value.updateInterval);
	const frequencyBands = ref<number[]>(Array.from({ length: opts.value.bands }, () => 0));

	const track = computed<AudioTrack | undefined>(() => {
		return getAudioTrack(toValue(props.trackOrTrackReference));
	});

	watchEffect((onCleanup) => {
		const currentTrack = track.value;

		if (currentTrack?.mediaStream === undefined) {
			return;
		}

		try {
			const { analyser, cleanup } = createAudioAnalyser(currentTrack, analyserOptions.value);
			const dataArray = new Float32Array(analyser.frequencyBinCount);

			const interval = setInterval(() => {
				analyser.getFloatFrequencyData(dataArray);
				frequencyBands.value = getFrequencyBands(dataArray, opts.value);
			}, updateInterval.value);

			onCleanup(() => {
				closeAnalyser(cleanup);
				clearInterval(interval);
			});
		} catch (error) {
			log.error('Error setting up multiband audio analyzer:', error);
		}
	});

	// Without a track nothing measures, so the bands follow their number here.
	watch(
		() => opts.value.bands,
		(bands) => {
			frequencyBands.value = Array.from({ length: bands }, (_, index) => {
				return frequencyBands.value[index] ?? 0;
			});
		},
	);

	const result: UseMultibandTrackVolume = {
		frequencyBands,
	};

	return result;
}

export function useAudioWaveform(props: UseAudioWaveformProps): UseAudioWaveform {
	// The options are read when they are used, so that a change of them counts.
	const opts = computed<Required<AudioWaveformOptions>>(() => {
		return { ...WAVEFORM_DEFAULTS, ...props.options };
	});
	const fftSize = computed<number>(() => getFFTSizeValue(opts.value.barCount));

	const aggregateWave = ref<Float32Array>(new Float32Array());
	const timeRef = ref<number>(performance.now());
	const updates = ref<number>(0);
	const bars = ref<number[]>([]);

	const track = computed<AudioTrack | undefined>(() => {
		return getAudioTrack(toValue(props.trackOrTrackReference));
	});

	function onUpdate(wave: Float32Array): void {
		bars.value = Array.from(
			filterData(wave, opts.value.barCount).map(
				(value) => Math.sqrt(value) * opts.value.volMultiplier,
			),
		);
	}

	function flushWave(length: number): void {
		const newData = new Float32Array(length);

		for (let i = 0; i < length; i++) {
			newData[i] = (aggregateWave.value[i] ?? 0) / updates.value;
			aggregateWave.value[i] = 0;
		}

		onUpdate(newData);
		timeRef.value = performance.now();
		updates.value = 0;
	}

	function aggregate(dataArray: Float32Array): void {
		if (aggregateWave.value.length !== dataArray.length) {
			aggregateWave.value = new Float32Array(dataArray.length);
		}

		for (let i = 0; i < dataArray.length; i++) {
			aggregateWave.value[i] = (aggregateWave.value[i] ?? 0) + (dataArray[i] ?? 0);
		}

		updates.value += 1;

		if (performance.now() - timeRef.value >= opts.value.updateInterval) {
			flushWave(dataArray.length);
		}
	}

	watchEffect((onCleanup) => {
		const currentTrack = track.value;

		if (currentTrack?.mediaStream === undefined) {
			return;
		}

		try {
			const size = fftSize.value;
			const { analyser, cleanup } = createAudioAnalyser(currentTrack, { fftSize: size });
			const dataArray = new Float32Array(size);
			let animationFrame = 0;

			function update(): void {
				animationFrame = requestAnimationFrame(update);
				analyser.getFloatTimeDomainData(dataArray);
				aggregate(dataArray);
			}

			animationFrame = requestAnimationFrame(update);

			onCleanup(() => {
				closeAnalyser(cleanup);
				cancelAnimationFrame(animationFrame);
			});
		} catch (error) {
			log.error('Error setting up audio waveform analyzer:', error);
		}
	});

	const result: UseAudioWaveform = {
		bars,
	};

	return result;
}
