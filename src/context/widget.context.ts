import type { WidgetState } from '@livekit/components-core';
import { createInjectionState } from '@vueuse/core';
import { shallowRef, type ShallowRef } from 'vue';

export interface WidgetMessageAction {
	readonly msg: 'show_chat' | 'hide_chat' | 'toggle_chat' | 'toggle_settings';
}

export interface UnreadMessagesAction {
	readonly msg: 'unread_msg';
	readonly count: number;
}

export type WidgetContextAction = WidgetMessageAction | UnreadMessagesAction;

export interface WidgetContext {
	readonly state: ShallowRef<WidgetState>;
	readonly dispatch: (action: WidgetContextAction) => void;
}

const DEFAULT_WIDGET_STATE: WidgetState = {
	showSettings: false,
	showChat: false,
	unreadMessages: 0,
};

export function widgetReducer(state: WidgetState, action: WidgetContextAction): WidgetState {
	if (action.msg === 'unread_msg') {
		return { ...state, unreadMessages: action.count };
	}

	if (action.msg === 'toggle_settings') {
		return { ...state, showSettings: state.showSettings !== true };
	}

	if (action.msg === 'hide_chat' || (action.msg === 'toggle_chat' && state.showChat)) {
		return { ...state, showChat: false };
	}

	return { ...state, showChat: true, unreadMessages: 0 };
}

export function createWidgetContext(initialValue?: WidgetState): WidgetContext {
	const state = shallowRef<WidgetState>(initialValue ?? DEFAULT_WIDGET_STATE);

	function dispatch(action: WidgetContextAction): void {
		state.value = widgetReducer(state.value, action);
	}

	const context: WidgetContext = {
		state,
		dispatch,
	};

	return context;
}

const [useProvideWidgetContext, useWidgetContextRaw] = createInjectionState(createWidgetContext);

export { useProvideWidgetContext };

export function useWidgetContext(): WidgetContext {
	const context = useWidgetContextRaw();

	if (context === undefined) {
		throw new Error(
			'Widget context not found. Make sure you have a WidgetContextProvider in your component tree.',
		);
	}

	return context;
}

export function useMaybeWidgetContext(): WidgetContext | undefined {
	return useWidgetContextRaw();
}

export function useEnsureWidgetContext(widgetContext?: WidgetContext): WidgetContext {
	if (widgetContext !== undefined) {
		return widgetContext;
	}

	return useWidgetContext();
}
