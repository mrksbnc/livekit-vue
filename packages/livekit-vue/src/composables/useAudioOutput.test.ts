import { mount } from '@vue/test-utils';
import { Room } from 'livekit-client';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';

import { RoomContextProvider } from '#/components/index.ts';
import {
	getAudioOutputState,
	supportsAudioOutputSelection,
	useAudioOutput,
	type UseAudioOutput,
	type UseAudioOutputProps,
} from '#/composables/useAudioOutput.ts';

function setUp(props: UseAudioOutputProps = {}, room?: Room): UseAudioOutput {
	let output!: UseAudioOutput;
	const Host = defineComponent({
		setup() {
			output = useAudioOutput(props);
			return () => h('div');
		},
	});

	if (room === undefined) {
		mount(Host);
	} else {
		mount(RoomContextProvider, { props: { room }, slots: { default: () => h(Host) } });
	}

	return output;
}

function inRoom(room: Room): UseAudioOutput {
	return setUp({}, room);
}

describe('useAudioOutput', () => {
	afterEach(() => {
		Reflect.deleteProperty(HTMLAudioElement.prototype, 'setSinkId');
	});

	it('shares the state of a room between its callers', () => {
		const room = new Room();
		const first = inRoom(room);
		const second = inRoom(room);

		expect(first.enabled.value).toBe(true);

		first.toggle();

		expect(second.enabled.value).toBe(false);
		expect(getAudioOutputState(room).value).toBe(false);
	});

	it('keeps the rooms apart', () => {
		const muted = inRoom(new Room());
		const other = inRoom(new Room());

		muted.setEnabled(false);

		expect(other.enabled.value).toBe(true);
	});

	it('takes the room from its props', () => {
		const room = new Room();
		const output = setUp({ room });

		output.setEnabled(false);

		expect(getAudioOutputState(room).value).toBe(false);
	});

	it('keeps a local state without a room', () => {
		const output = setUp();

		output.toggle();

		expect(output.enabled.value).toBe(false);
	});

	it('tells whether the browser can pick the speaker', () => {
		expect(supportsAudioOutputSelection()).toBe(false);

		Object.defineProperty(HTMLAudioElement.prototype, 'setSinkId', {
			configurable: true,
			value: () => Promise.resolve(),
		});

		expect(setUp().canSelectDevice).toBe(true);
	});
});
