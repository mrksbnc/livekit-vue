import { isTrackReferencePinned, type TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { computed, type ComputedRef } from 'vue';

import { useMaybeLayoutContext } from '#/context/layout.context.ts';
import { useEnsureTrackRef } from '#/context/track-reference.context.ts';

export interface FocusToggleAttributes {
	readonly 'data-lk-toggle-focused'?: boolean;
}

export interface FocusToggleProps {
	readonly trackRef?: TrackReferenceOrPlaceholder;
}

export interface UseFocusToggle {
	readonly inFocus: ComputedRef<boolean>;
	readonly attributes: ComputedRef<FocusToggleAttributes>;
	readonly onClick: () => void;
}

export function useFocusToggle(props: FocusToggleProps): UseFocusToggle {
	const trackReference = useEnsureTrackRef(() => props.trackRef);
	const layoutContext = useMaybeLayoutContext();

	const inFocus = computed<boolean>(() => {
		const pinState = layoutContext?.value.pin.state.value;

		return isTrackReferencePinned(trackReference.value, pinState);
	});

	const attributes = computed<FocusToggleAttributes>(() => {
		return {
			'data-lk-toggle-focused': inFocus.value,
		};
	});

	function onClick(): void {
		if (inFocus.value) {
			layoutContext?.value.pin.dispatch({
				msg: 'clear_pin',
			});
		} else {
			layoutContext?.value.pin.dispatch({
				msg: 'set_pin',
				trackReference: trackReference.value,
			});
		}
	}

	const focusToggle: UseFocusToggle = {
		inFocus,
		attributes,
		onClick,
	};

	return focusToggle;
}
