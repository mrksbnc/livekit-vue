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
import { computed, ref, shallowRef, watch, type ComputedRef, type Ref } from 'vue';

import { useMaybeRoomContext } from '#/context/room.context.ts';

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
	const publication = shallowRef<LocalTrackPublication | undefined>(getPublication());

	// Not a ref: the observers below must not run again when a click sets it.
	let userInteraction = false;

	const track = computed<LocalTrackPublication | undefined>(() => {
		return publication.value;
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

	function getPublication(): LocalTrackPublication | undefined {
		return room?.value.localParticipant.getTrackPublication(props.source);
	}

	const toggle: ToggleFunction = (forceState, captureOptions) => {
		return mediaToggle.value.toggle(forceState, captureOptions);
	};

	function onClick(evt: MouseEvent): void {
		userInteraction = true;

		toggle().catch((error: unknown) => {
			log.error('Failed to toggle track:', error);
			userInteraction = false;
		});

		props.customOnClickHandler?.(evt);
	}

	// A `watch` and not a `watchEffect`: the observers emit when they are subscribed, and what they
	// read then must not become a dependency.
	watch(
		mediaToggle,
		(current, _previous, onCleanup) => {
			const enabledSubscription = current.enabledObserver.subscribe({
				next: (value) => {
					// The track is published and unpublished with the state of the toggle.
					publication.value = getPublication();
					enabled.value = value;
				},
				error: (error: unknown) => {
					log.error('Error in enabled state observer:', error);
				},
			});

			const pendingSubscription = current.pendingObserver.subscribe({
				next: (value) => {
					pending.value = value;
				},
				error: (error: unknown) => {
					log.error('Error in pending state observer:', error);
				},
			});

			onCleanup(() => {
				enabledSubscription.unsubscribe();
				pendingSubscription.unsubscribe();
			});
		},
		{ immediate: true },
	);

	// One event for each change of the state, and one for the first state.
	watch(
		enabled,
		(value) => {
			props.onChange?.(value, userInteraction);
			userInteraction = false;
		},
		{ immediate: true, flush: 'sync' },
	);

	// Only at the start. A toggle that is set up again, for new options or another room, keeps the
	// state that it has: the user can have changed it since.
	if (props.initialState !== undefined) {
		mediaToggle.value.toggle(props.initialState).catch((error: unknown) => {
			log.error('Failed to set initial state:', error);
			userInteraction = false;
		});
	}

	const result: UseTrackToggle = {
		toggle,
		enabled,
		pending,
		track,
		attributes,
		onClick,
		disabled,
	};

	return result;
}
