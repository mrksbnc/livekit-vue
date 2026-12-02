import {
	log,
	setupManualToggle,
	setupMediaToggle,
	type CaptureOptionsBySource,
	type ToggleSource,
} from '@livekit/components-core';
import type {
	AudioCaptureOptions,
	LocalTrackPublication,
	ScreenShareCaptureOptions,
	TrackPublishOptions,
	VideoCaptureOptions,
} from 'livekit-client';
import { computed, ref, watch, watchEffect, type ComputedRef, type Ref } from 'vue';

import { useMaybeRoomContext } from '@/context/room.context';

export interface UseTrackToggleProps {
	readonly source: ToggleSource;
	readonly initialState?: boolean;
	readonly captureOptions?: CaptureOptionsBySource<ToggleSource>;
	readonly publishOptions?: TrackPublishOptions;
	readonly onChange?: (enabled: boolean, isUserInitiated: boolean) => void;
	readonly onDeviceError?: (error: unknown) => void;
	readonly customOnClickHandler?: (evt: MouseEvent) => void;
}

export interface ToggleButtonAttributes {
	readonly 'aria-pressed': boolean;
	readonly 'data-lk-source': ToggleSource;
	readonly 'data-lk-enabled': boolean;
}

export type ToggleFunction = (
	forceState?: boolean,
	captureOptions?: VideoCaptureOptions | AudioCaptureOptions | ScreenShareCaptureOptions,
) => Promise<boolean | undefined | void>;

export interface UseTrackToggle {
	readonly toggle?: ToggleFunction;
	readonly enabled: Ref<boolean>;
	readonly pending: Ref<boolean>;
	readonly track: ComputedRef<LocalTrackPublication | undefined>;
	readonly attributes: ComputedRef<ToggleButtonAttributes>;
	readonly disabled: ComputedRef<boolean>;
	readonly onClick: (evt: MouseEvent) => void;
}

type MediaToggle = ReturnType<typeof setupMediaToggle | typeof setupManualToggle>;

export function useTrackToggle(props: UseTrackToggleProps): UseTrackToggle {
	const room = useMaybeRoomContext();

	const enabled = ref<boolean>(props.initialState ?? false);
	const pending = ref<boolean>(false);
	const userInteraction = ref<boolean>(false);

	const track = computed<LocalTrackPublication | undefined>(() => {
		return room?.value.localParticipant.getTrackPublication(props.source);
	});

	const mediaToggle = computed<MediaToggle>(() => {
		if (room === undefined) {
			return setupManualToggle();
		}

		try {
			return setupMediaToggle(
				props.source,
				room.value,
				props.captureOptions,
				props.publishOptions,
				props.onDeviceError,
			);
		} catch (error) {
			log.error('Failed to set up media toggle:', error);

			return setupManualToggle();
		}
	});

	const attributes = computed<ToggleButtonAttributes>(() => {
		return {
			'aria-pressed': enabled.value,
			'data-lk-source': props.source,
			'data-lk-enabled': enabled.value,
		};
	});

	const disabled = computed<boolean>(() => {
		return pending.value;
	});

	function onClick(evt: MouseEvent): void {
		userInteraction.value = true;

		mediaToggle.value.toggle().catch((error: unknown) => {
			log.error('Failed to toggle track:', error);
			userInteraction.value = false;
		});

		props.customOnClickHandler?.(evt);
	}

	watchEffect((onCleanup) => {
		const subscription = mediaToggle.value.enabledObserver.subscribe({
			next: (value) => {
				enabled.value = value;

				if (props.onChange !== undefined) {
					props.onChange(value, userInteraction.value);
					userInteraction.value = false;
				}
			},
			error: (error: unknown) => {
				log.error('Error in enabled state observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	watchEffect((onCleanup) => {
		const subscription = mediaToggle.value.pendingObserver.subscribe({
			next: (value) => {
				pending.value = value;
			},
			error: (error: unknown) => {
				log.error('Error in pending state observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	watch(
		mediaToggle,
		(current) => {
			if (props.initialState === undefined) {
				return;
			}

			current.toggle(props.initialState).catch((error: unknown) => {
				log.error('Failed to set initial state:', error);
				userInteraction.value = false;
			});
		},
		{ immediate: true },
	);

	const result: UseTrackToggle = {
		toggle: mediaToggle.value.toggle,
		enabled,
		pending,
		track,
		attributes,
		onClick,
		disabled,
	};

	return result;
}
