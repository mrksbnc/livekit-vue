import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { mount } from '@vue/test-utils';
import { Participant, Track } from 'livekit-client';
import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';

import {
	createPinContext,
	pinReducer,
	useEnsurePinContext,
	useMaybePinContext,
	usePinContext,
	useProvidePinContext,
	type PinContext,
} from '#/context/pin.context.ts';
import {
	createWidgetContext,
	useEnsureWidgetContext,
	useMaybeWidgetContext,
	useProvideWidgetContext,
	useWidgetContext,
	widgetReducer,
	type WidgetContext,
} from '#/context/widget.context.ts';

function consume<T>(provide: (() => void) | undefined, read: () => T): T {
	let value: T | undefined;

	const Consumer = defineComponent({
		setup() {
			value = read();

			return () => h('div');
		},
	});

	const Provider = defineComponent({
		setup() {
			provide?.();

			return () => h(Consumer);
		},
	});

	mount(Provider);

	return value as T;
}

describe('the pin context', () => {
	const trackRef: TrackReferenceOrPlaceholder = {
		participant: new Participant('PA_ada', 'ada'),
		source: Track.Source.Camera,
	};

	it('pins one track and clears it', () => {
		expect(pinReducer([], { msg: 'set_pin', trackReference: trackRef })).toEqual([trackRef]);
		expect(pinReducer([trackRef], { msg: 'clear_pin' })).toEqual([]);
	});

	it('starts from the initial value, and dispatches actions', () => {
		const context = createPinContext([trackRef]);

		expect(context.state.value).toEqual([trackRef]);

		context.dispatch({ msg: 'clear_pin' });

		expect(context.state.value).toEqual([]);
		expect(createPinContext().state.value).toEqual([]);
	});

	it('is shared with the subtree of its provider', () => {
		const context = consume(() => useProvidePinContext(), usePinContext);

		expect(context.state.value).toEqual([]);
		expect(
			consume(
				() => useProvidePinContext(),
				() => useEnsurePinContext(),
			),
		).toBeDefined();
	});

	it('prefers the context it receives', () => {
		const own: PinContext = createPinContext();

		expect(consume(undefined, () => useEnsurePinContext(own))).toBe(own);
	});

	it('is missing outside a provider', () => {
		expect(consume(undefined, useMaybePinContext)).toBeUndefined();
		expect(() => consume(undefined, usePinContext)).toThrow('Pin context not found.');
	});
});

describe('the widget context', () => {
	const closed = { showChat: false, showSettings: false, unreadMessages: 3 };

	it('opens, closes and toggles the chat', () => {
		const open = widgetReducer(closed, { msg: 'show_chat' });

		expect(open).toEqual({ showChat: true, showSettings: false, unreadMessages: 0 });
		expect(widgetReducer(open, { msg: 'hide_chat' }).showChat).toBe(false);
		expect(widgetReducer(open, { msg: 'toggle_chat' }).showChat).toBe(false);
		expect(widgetReducer(closed, { msg: 'toggle_chat' }).showChat).toBe(true);
	});

	it('toggles the settings and counts the unread messages', () => {
		expect(widgetReducer(closed, { msg: 'toggle_settings' }).showSettings).toBe(true);
		expect(widgetReducer(closed, { msg: 'unread_msg', count: 7 }).unreadMessages).toBe(7);
	});

	it('starts closed, and dispatches actions', () => {
		const context = createWidgetContext();

		expect(context.state.value).toEqual({
			showChat: false,
			showSettings: false,
			unreadMessages: 0,
		});

		context.dispatch({ msg: 'toggle_chat' });

		expect(context.state.value.showChat).toBe(true);
		expect(createWidgetContext(closed).state.value).toBe(closed);
	});

	it('is shared with the subtree of its provider', () => {
		expect(consume(() => useProvideWidgetContext(), useWidgetContext)).toBeDefined();
		expect(
			consume(
				() => useProvideWidgetContext(),
				() => useEnsureWidgetContext(),
			),
		).toBeDefined();
	});

	it('prefers the context it receives', () => {
		const own: WidgetContext = createWidgetContext();

		expect(consume(undefined, () => useEnsureWidgetContext(own))).toBe(own);
	});

	it('is missing outside a provider', () => {
		expect(consume(undefined, useMaybeWidgetContext)).toBeUndefined();
		expect(() => consume(undefined, useWidgetContext)).toThrow('Widget context not found.');
	});
});
