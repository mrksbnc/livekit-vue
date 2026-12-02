import type { PinState, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { createInjectionState } from '@vueuse/core';
import { shallowRef, type ShallowRef } from 'vue';

export interface SetPinAction {
	readonly msg: 'set_pin';
	readonly trackReference: TrackReferenceOrPlaceholder;
}

export interface ClearPinAction {
	readonly msg: 'clear_pin';
}

export type PinContextAction = SetPinAction | ClearPinAction;

export interface PinContext {
	readonly state: ShallowRef<PinState>;
	readonly dispatch: (action: PinContextAction) => void;
}

export function pinReducer(_state: PinState, action: PinContextAction): PinState {
	if (action.msg === 'set_pin') {
		return [action.trackReference];
	}

	return [];
}

export function createPinContext(initialValue?: PinState): PinContext {
	const state = shallowRef<PinState>(initialValue ?? []);

	function dispatch(action: PinContextAction): void {
		state.value = pinReducer(state.value, action);
	}

	const context: PinContext = {
		state,
		dispatch,
	};

	return context;
}

const [useProvidePinContext, usePinContextRaw] = createInjectionState(createPinContext);

export { usePinContextRaw, useProvidePinContext };

export function usePinContext(): PinContext {
	const context = usePinContextRaw();

	if (context === undefined) {
		throw new Error(
			'Pin context not found. Make sure you have a PinContextProvider in your component tree.',
		);
	}

	return context;
}

export function useMaybePinContext(): PinContext | undefined {
	return usePinContextRaw();
}

export function useEnsurePinContext(pinContext?: PinContext): PinContext {
	if (pinContext !== undefined) {
		return pinContext;
	}

	return usePinContext();
}
