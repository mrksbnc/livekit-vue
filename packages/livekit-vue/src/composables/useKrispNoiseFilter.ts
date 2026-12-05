import { log, type TrackReferenceOrPlaceholder } from '@livekit/components-core';
import type { KrispNoiseFilterProcessor, NoiseFilterOptions } from '@livekit/krisp-noise-filter';
import { LocalAudioTrack, type Room, type TrackProcessor } from 'livekit-client';
import {
	computed,
	ref,
	shallowRef,
	toValue,
	watch,
	type MaybeRefOrGetter,
	type Ref,
	type ShallowRef,
} from 'vue';

import { useLocalParticipant } from './useLocalParticipant.ts';

export interface UseKrispNoiseFilterProps {
	readonly room?: Room;
	readonly trackRef?: MaybeRefOrGetter<TrackReferenceOrPlaceholder | undefined>;
	readonly filterOptions?: NoiseFilterOptions;
}

export interface UseKrispNoiseFilter {
	readonly setNoiseFilterEnabled: (enable: boolean) => Promise<void>;
	readonly isNoiseFilterEnabled: Readonly<Ref<boolean>>;
	readonly isNoiseFilterPending: Readonly<Ref<boolean>>;
	readonly processor: Readonly<ShallowRef<KrispNoiseFilterProcessor | undefined>>;
}

const KRISP_PROCESSOR_NAME = 'livekit-noise-filter';

function isKrispProcessor(
	processor: TrackProcessor<LocalAudioTrack['kind']> | KrispNoiseFilterProcessor,
): processor is KrispNoiseFilterProcessor {
	return processor.name === KRISP_PROCESSOR_NAME && 'setEnabled' in processor;
}

export function useKrispNoiseFilter(props: UseKrispNoiseFilterProps = {}): UseKrispNoiseFilter {
	const { microphoneTrack } = useLocalParticipant({ room: props.room });

	const shouldEnable = ref<boolean>(false);
	const isNoiseFilterPending = ref<boolean>(false);
	const isNoiseFilterEnabled = ref<boolean>(false);
	const processor = shallowRef<KrispNoiseFilterProcessor | undefined>();

	const microphoneAudioTrack = computed<LocalAudioTrack | undefined>(() => {
		const publication = toValue(props.trackRef)?.publication ?? microphoneTrack.value;
		const track = publication?.track;

		return track instanceof LocalAudioTrack ? track : undefined;
	});

	function settle(enabled: boolean): void {
		isNoiseFilterEnabled.value = enabled;
		isNoiseFilterPending.value = false;
	}

	function toggleAttached(current: KrispNoiseFilterProcessor, enable: boolean): void {
		isNoiseFilterPending.value = true;

		current
			.setEnabled(enable)
			.then(() => {
				settle(enable);
			})
			.catch((error: unknown) => {
				log.error('Krisp hook: error toggling filter', error);
				settle(current.isEnabled());
			});
	}

	function attach(track: LocalAudioTrack, krisp: KrispNoiseFilterProcessor): void {
		isNoiseFilterPending.value = true;

		track
			.setProcessor(krisp)
			.then(() => krisp.setEnabled(true))
			.then(() => {
				settle(true);
			})
			.catch((error: unknown) => {
				log.error('Krisp hook: error enabling filter', error);
				settle(false);
			});
	}

	function apply(): void {
		const track = microphoneAudioTrack.value;
		const krisp = processor.value;

		if (track === undefined || krisp === undefined) {
			return;
		}

		const current = track.getProcessor();

		if (current !== undefined && isKrispProcessor(current)) {
			toggleAttached(current, shouldEnable.value);

			return;
		}

		if (current === undefined && shouldEnable.value) {
			attach(track, krisp);

			return;
		}

		isNoiseFilterPending.value = false;
	}

	async function setNoiseFilterEnabled(enable: boolean): Promise<void> {
		if (enable) {
			const { KrispNoiseFilter, isKrispNoiseFilterSupported } =
				await import('@livekit/krisp-noise-filter');

			if (!isKrispNoiseFilterSupported()) {
				log.warn('LiveKit-Krisp noise filter is not supported in this browser');

				return;
			}

			processor.value ??= KrispNoiseFilter(props.filterOptions);
		}

		if (shouldEnable.value !== enable) {
			isNoiseFilterPending.value = true;
		}

		shouldEnable.value = enable;
	}

	watch([shouldEnable, microphoneAudioTrack, processor], apply);

	const noiseFilter: UseKrispNoiseFilter = {
		setNoiseFilterEnabled,
		isNoiseFilterEnabled,
		isNoiseFilterPending,
		processor,
	};

	return noiseFilter;
}
