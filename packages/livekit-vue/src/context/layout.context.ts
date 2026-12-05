import { createInjectionState } from '@vueuse/core';
import { shallowRef, type ShallowRef } from 'vue';

import { createPinContext, type PinContext } from './pin.context.ts';
import { createWidgetContext, type WidgetContext } from './widget.context.ts';

export interface LayoutContext {
	pin: PinContext;
	widget: WidgetContext;
}

const [useProvideLayoutContext, useLayoutContextRaw] = createInjectionState(
	(initialState?: LayoutContext): ShallowRef<LayoutContext> => {
		return shallowRef<LayoutContext>(initialState ?? createLayoutContext());
	},
);

export function useLayoutContext(): ShallowRef<LayoutContext> {
	const context = useLayoutContextRaw();

	if (context === undefined) {
		throw new Error(
			'Layout context not found. Make sure you have a LayoutContextProvider in your component tree.',
		);
	}

	return context;
}

export { useLayoutContextRaw, useProvideLayoutContext };

export function useMaybeLayoutContext(): ShallowRef<LayoutContext> | undefined {
	return useLayoutContextRaw();
}

export function useEnsureLayoutContext(layoutContext?: LayoutContext): ShallowRef<LayoutContext> {
	if (layoutContext !== undefined) {
		return shallowRef<LayoutContext>(layoutContext);
	}

	return useLayoutContext();
}

export function createLayoutContext(): LayoutContext {
	return {
		pin: createPinContext(),
		widget: createWidgetContext(),
	};
}

export function useCreateLayoutContext(): LayoutContext {
	return createLayoutContext();
}

export function useEnsureCreateLayoutContext(
	layoutContext?: LayoutContext,
): ShallowRef<LayoutContext> {
	return shallowRef<LayoutContext>(layoutContext ?? createLayoutContext());
}
