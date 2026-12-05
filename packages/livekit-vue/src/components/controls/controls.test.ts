import * as componentsCore from '@livekit/components-core';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import {
	Participant,
	ParticipantEvent,
	Room,
	Track,
	type LocalTrackPublication,
} from 'livekit-client';
import { BehaviorSubject } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	defineComponent,
	effectScope,
	h,
	nextTick,
	ref,
	type Component,
	type ShallowRef,
} from 'vue';

import {
	AudioOutputToggle,
	ChatToggle,
	ClearPinButton,
	DisconnectButton,
	MediaDeviceSelect,
	PaginationControl,
	PaginationIndicator,
	RaiseHandToggle,
	RoomContextProvider,
	SettingsMenuToggle,
	StartAudio,
	TrackToggle,
	VideoQualitySelect,
} from '#/components/index.ts';
import { getAudioOutputState } from '#/composables/useAudioOutput.ts';
import { useVideoQuality } from '#/composables/useVideoQuality.ts';
import type { LayoutContext } from '#/context/layout.context.ts';
import { useProvideLayoutContext } from '#/context/layout.context.ts';

import { allowRaisedHand } from '../../../test/raised-hand.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, createMediaDeviceObserver: vi.fn(actual.createMediaDeviceObserver) };
});

interface LayoutHarness {
	readonly wrapper: VueWrapper;
	readonly layout: () => LayoutContext;
}

function withLayout(child: () => ReturnType<typeof h>): LayoutHarness {
	let layout!: ShallowRef<LayoutContext>;
	const Host = defineComponent({
		setup() {
			layout = useProvideLayoutContext();
			return child;
		},
	});
	const harness: LayoutHarness = { wrapper: mount(Host), layout: () => layout.value };

	return harness;
}

function inRoom(
	component: Component,
	props: Record<string, unknown> = {},
	room = new Room(),
): VueWrapper {
	return mount(RoomContextProvider, {
		props: { room },
		slots: { default: () => h(component, props) },
	});
}

function publication(): LocalTrackPublication {
	return {} as unknown as LocalTrackPublication;
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('TrackToggle', () => {
	it('renders the source icon and state attributes', () => {
		const wrapper = inRoom(TrackToggle, { source: Track.Source.Microphone });
		const button = wrapper.get('button');
		expect(button.attributes('data-lk-source')).toBe('microphone');
		expect(button.attributes('aria-pressed')).toBe('false');
		expect(button.find('svg').exists()).toBe(true);
	});

	it('hides the icon on request', () => {
		const wrapper = inRoom(TrackToggle, { source: Track.Source.Camera, showIcon: false });
		expect(wrapper.find('svg').exists()).toBe(false);
	});

	it('toggles the track when the enabled model changes', async () => {
		const room = new Room();
		const setCamera = vi
			.spyOn(room.localParticipant, 'setCameraEnabled')
			.mockResolvedValue(undefined);
		const enabled = ref<boolean>(false);
		mount(RoomContextProvider, {
			props: { room },
			slots: {
				default: () =>
					h(TrackToggle, {
						source: Track.Source.Camera,
						enabled: enabled.value,
						'onUpdate:enabled': (value: boolean | undefined) => (enabled.value = value ?? false),
					}),
			},
		});
		await flushPromises();
		setCamera.mockClear();

		enabled.value = true;
		await flushPromises();
		expect(setCamera).toHaveBeenCalledWith(true, undefined, undefined);
	});

	it('stays on after a click outside a room when it starts off', async () => {
		const onChange = vi.fn();
		const wrapper = mount(TrackToggle, {
			props: { source: Track.Source.Camera, initialState: false, onChange },
		});
		await flushPromises();

		await wrapper.get('button').trigger('click');
		await flushPromises();

		expect(wrapper.get('button').attributes('aria-pressed')).toBe('true');
		expect(onChange).toHaveBeenLastCalledWith(true, true);
	});

	it('emits one change for a click in a room, as started by the user', async () => {
		const room = new Room();
		let isEnabled = false;
		vi.spyOn(room.localParticipant, 'isMicrophoneEnabled', 'get').mockImplementation(
			() => isEnabled,
		);
		// The microphone turns on some time after the request, as a real one does.
		vi.spyOn(room.localParticipant, 'setMicrophoneEnabled').mockImplementation(async (next) => {
			await new Promise((resolve) => setTimeout(resolve, 10));
			isEnabled = next;
			room.localParticipant.emit(ParticipantEvent.LocalTrackPublished, publication());

			return undefined;
		});
		const onChange = vi.fn();
		const wrapper = inRoom(TrackToggle, { source: Track.Source.Microphone, onChange }, room);
		await flushPromises();
		onChange.mockClear();

		await wrapper.get('button').trigger('click');
		await vi.waitFor(() => {
			expect(wrapper.get('button').attributes('aria-pressed')).toBe('true');
		});

		expect(onChange.mock.calls).toEqual([[true, true]]);
	});

	it('reports a change that the user did not start', async () => {
		const room = new Room();
		let isEnabled = true;
		vi.spyOn(room.localParticipant, 'isMicrophoneEnabled', 'get').mockImplementation(
			() => isEnabled,
		);
		const onChange = vi.fn();
		inRoom(TrackToggle, { source: Track.Source.Microphone, onChange }, room);
		await flushPromises();
		onChange.mockClear();

		isEnabled = false;
		room.localParticipant.emit(ParticipantEvent.TrackMuted, publication());
		await flushPromises();

		expect(onChange.mock.calls).toEqual([[false, false]]);
	});
});

describe('AudioOutputToggle', () => {
	it('mutes and unmutes the output of the room', async () => {
		const room = new Room();
		const wrapper = mount(RoomContextProvider, {
			props: { room },
			slots: { default: () => h(AudioOutputToggle) },
		});
		const button = wrapper.get('.lk-audio-output-toggle');

		expect(button.attributes('aria-pressed')).toBe('true');
		expect(button.find('svg').exists()).toBe(true);

		await button.trigger('click');

		expect(getAudioOutputState(room).value).toBe(false);
		expect(button.attributes('aria-pressed')).toBe('false');
		expect(button.attributes('data-lk-enabled')).toBe('false');
	});

	it('follows and updates its enabled model', async () => {
		const wrapper = mount(AudioOutputToggle, {
			props: { enabled: false, showIcon: false },
			slots: { default: 'Speaker' },
		});
		const button = wrapper.get('button');

		expect(button.attributes('aria-pressed')).toBe('false');
		expect(button.find('svg').exists()).toBe(false);

		await button.trigger('click');

		expect(wrapper.emitted('update:enabled')).toEqual([[true]]);
		expect(wrapper.emitted('change')).toEqual([[true]]);

		await wrapper.setProps({ enabled: true });
		await wrapper.setProps({ enabled: false });

		expect(button.attributes('aria-pressed')).toBe('false');
	});
});

describe('layout toggles', () => {
	it('ChatToggle toggles the chat and shows the unread count', async () => {
		const { wrapper, layout } = withLayout(() => h(ChatToggle));
		const button = wrapper.get('button');
		expect(button.attributes('aria-pressed')).toBe('false');
		expect(button.attributes('data-lk-unread-msgs')).toBe('0');

		layout().widget.dispatch({ msg: 'unread_msg', count: 12 });
		await nextTick();
		expect(button.attributes('data-lk-unread-msgs')).toBe('9+');

		await button.trigger('click');
		expect(layout().widget.state.value.showChat).toBe(true);
		expect(button.attributes('aria-pressed')).toBe('true');
	});

	it('SettingsMenuToggle toggles the settings', async () => {
		const { wrapper, layout } = withLayout(() => h(SettingsMenuToggle));
		await wrapper.get('button').trigger('click');
		expect(layout().widget.state.value.showSettings).toBe(true);
	});

	it('ClearPinButton is disabled until a track is pinned', async () => {
		const { wrapper, layout } = withLayout(() => h(ClearPinButton));
		const button = wrapper.get('button');
		expect(button.attributes('disabled')).toBeDefined();

		layout().pin.dispatch({
			msg: 'set_pin',
			trackReference: { participant: new Participant('PA_a', 'a'), source: Track.Source.Camera },
		});
		await nextTick();
		expect(button.attributes('disabled')).toBeUndefined();

		await button.trigger('click');
		expect(layout().pin.state.value).toEqual([]);
	});
});

describe('RaiseHandToggle', () => {
	it('raises and lowers the hand, with the name of what it does', async () => {
		const room = new Room();
		const answer = Promise.withResolvers<void>();

		allowRaisedHand(room, answer.promise);

		const button = inRoom(RaiseHandToggle, {}, room).get('button');

		expect(button.attributes()).toMatchObject({
			'aria-label': 'Raise hand',
			'data-lk-raised': 'false',
			title: 'Raise hand',
		});

		await button.trigger('click');

		expect(button.attributes()).toMatchObject({
			'aria-busy': 'true',
			'aria-label': 'Lower hand',
			'data-lk-raised': 'true',
		});

		answer.resolve();
		await flushPromises();

		expect(button.attributes('aria-busy')).toBe('false');
		expect(button.attributes('data-lk-raised')).toBe('true');

		await button.trigger('click');
		await flushPromises();

		expect(button.attributes('data-lk-raised')).toBe('false');
	});

	it('is disabled without the permission', () => {
		expect(inRoom(RaiseHandToggle).get('button').attributes('disabled')).toBeDefined();
	});

	it('emits the error of a change that fails', async () => {
		const room = new Room();
		const error = new Error('no permission');
		const onError = vi.fn();

		allowRaisedHand(room).mockRejectedValueOnce(error);

		await inRoom(RaiseHandToggle, { onError }, room).get('button').trigger('click');
		await flushPromises();

		expect(onError).toHaveBeenCalledExactlyOnceWith(error);
	});

	it('takes its name from the slot', () => {
		const room = new Room();

		allowRaisedHand(room);

		const wrapper = mount(RoomContextProvider, {
			props: { room },
			slots: {
				default: () =>
					h(
						RaiseHandToggle,
						{ showIcon: false },
						{
							default: ({ isRaised }: { isRaised: boolean }) => (isRaised ? 'Down' : 'Up'),
						},
					),
			},
		});
		const button = wrapper.get('button');

		expect(button.text()).toBe('Up');
		expect(button.attributes('aria-label')).toBeUndefined();
		expect(button.find('svg').exists()).toBe(false);
	});
});

describe('DisconnectButton', () => {
	it('is disabled while the room is disconnected', () => {
		const wrapper = inRoom(DisconnectButton);
		expect(wrapper.get('button').attributes('disabled')).toBeDefined();
		expect(wrapper.get('button').classes()).toContain('lk-disconnect-button');
	});
});

describe('StartAudio', () => {
	it('renders while the browser blocks audio and starts it on click', async () => {
		const room = new Room();
		const startAudio = vi.spyOn(room, 'startAudio').mockResolvedValue(undefined);
		const wrapper = inRoom(StartAudio, { label: 'Play' }, room);
		const button = wrapper.find('button');
		expect(button.exists()).toBe(!room.canPlaybackAudio);
		if (button.exists()) {
			expect(button.text()).toBe('Play');
			await button.trigger('click');
			expect(startAudio).toHaveBeenCalled();
		}
	});
});

describe('MediaDeviceSelect', () => {
	it('lists the devices and switches on click', async () => {
		const devices = [
			{ deviceId: 'a', kind: 'audioinput', label: 'Mic A', groupId: '' },
			{ deviceId: 'b', kind: 'audioinput', label: 'Mic B', groupId: '' },
		] as MediaDeviceInfo[];
		vi.mocked(componentsCore.createMediaDeviceObserver).mockReturnValue(
			new BehaviorSubject(devices),
		);
		Object.defineProperty(navigator, 'mediaDevices', {
			configurable: true,
			value: { addEventListener: vi.fn(), removeEventListener: vi.fn() },
		});
		const room = new Room();
		const switchDevice = vi.spyOn(room, 'switchActiveDevice').mockResolvedValue(true);

		const wrapper = inRoom(MediaDeviceSelect, { kind: 'audioinput' }, room);
		await flushPromises();

		const items = wrapper.findAll('li');
		expect(items.map((item) => item.text())).toEqual(['Mic A', 'Mic B']);
		expect(items[0]?.get('button').attributes('aria-current')).toBe('true');
		expect(items[1]?.get('button').attributes('aria-current')).toBeUndefined();

		await items[1]!.get('button').trigger('click');
		await flushPromises();
		expect(switchDevice).toHaveBeenCalledWith('audioinput', 'b', true);
	});

	it('names a device that has no label after its kind', async () => {
		const devices = [
			{ deviceId: '', kind: 'videoinput', label: '', groupId: '' },
		] as MediaDeviceInfo[];
		vi.mocked(componentsCore.createMediaDeviceObserver).mockReturnValue(
			new BehaviorSubject(devices),
		);
		Object.defineProperty(navigator, 'mediaDevices', {
			configurable: true,
			value: { addEventListener: vi.fn(), removeEventListener: vi.fn() },
		});

		const wrapper = inRoom(MediaDeviceSelect, { kind: 'videoinput' }, new Room());
		await flushPromises();

		expect(wrapper.get('button').text()).toBe('Camera 1');
		expect(wrapper.get('li').attributes('id')).toBeUndefined();
	});

	it('applies the initial selection without an exact match', async () => {
		vi.mocked(componentsCore.createMediaDeviceObserver).mockReturnValue(new BehaviorSubject([]));
		Object.defineProperty(navigator, 'mediaDevices', {
			configurable: true,
			value: { addEventListener: vi.fn(), removeEventListener: vi.fn() },
		});
		const room = new Room();
		const switchDevice = vi.spyOn(room, 'switchActiveDevice').mockResolvedValue(true);

		inRoom(MediaDeviceSelect, { kind: 'videoinput', initialSelection: 'default' }, room);
		await flushPromises();

		expect(switchDevice).toHaveBeenCalledWith('videoinput', 'default', false);
	});
});

describe('VideoQualitySelect', () => {
	it('lists the receive qualities and marks the active one', () => {
		const wrapper = inRoom(VideoQualitySelect);

		const items = wrapper.findAll('li');
		expect(items.map((item) => item.get('.lk-video-quality-label').text())).toEqual([
			'Auto',
			'Medium',
			'Low',
		]);
		// Each quality says what it means, in the button.
		expect(items.map((item) => item.get('.lk-video-quality-hint').text())).toEqual([
			'Follows your connection',
			'Uses less data',
			'Uses the least data',
		]);
		expect(wrapper.get('ul').attributes('aria-label')).toBe('Video you receive');
		expect(items[0]?.attributes('data-lk-active')).toBe('true');
		expect(wrapper.get('ul').classes()).toContain('lk-video-quality-select');
	});

	it('switches the receive quality on click', async () => {
		const wrapper = inRoom(VideoQualitySelect);

		await wrapper.findAll('button')[2]!.trigger('click');

		expect(wrapper.findAll('button')[2]?.attributes('aria-current')).toBe('true');

		await wrapper.findAll('button')[0]!.trigger('click');

		expect(wrapper.findAll('button')[0]?.attributes('aria-current')).toBe('true');
	});

	it('marks auto for the high quality', () => {
		const room = new Room();
		const scope = effectScope();
		scope.run(() => {
			useVideoQuality({ room }).setReceiveQuality('high');
		});

		const wrapper = inRoom(VideoQualitySelect, {}, room);

		expect(wrapper.findAll('button')[0]?.attributes('aria-current')).toBe('true');
		scope.stop();
	});

	it('restores the resolution of the room with auto', async () => {
		const room = new Room();
		Object.defineProperty(room.localParticipant, 'isCameraEnabled', { value: true });
		const wrapper = inRoom(VideoQualitySelect, { kind: 'send' }, room);

		await wrapper.findAll('button')[1]!.trigger('click');

		expect(room.options.videoCaptureDefaults?.resolution?.height).toBe(1080);

		await wrapper.findAll('button')[0]!.trigger('click');

		expect(room.options.videoCaptureDefaults?.resolution?.height).toBe(720);
		expect(wrapper.findAll('button')[0]?.attributes('aria-current')).toBe('true');
	});

	it('disables the send resolutions while the camera is off', () => {
		const wrapper = inRoom(VideoQualitySelect, { kind: 'send' });

		const buttons = wrapper.findAll('button');
		expect(buttons.map((button) => button.get('.lk-video-quality-label').text())).toEqual([
			'Auto',
			'1080p',
			'720p',
			'360p',
		]);
		expect(buttons.every((button) => button.attributes('disabled') !== undefined)).toBe(true);
		// The list says why it can not be used.
		expect(wrapper.get('.lk-video-quality-note').text()).toBe(
			'Turn on your camera to change this.',
		);
	});

	it('emits the error of a failed camera restart', async () => {
		const room = new Room();
		Object.defineProperty(room.localParticipant, 'isCameraEnabled', { value: true });
		vi.spyOn(room.localParticipant, 'getTrackPublication').mockReturnValue({
			videoTrack: {
				isMuted: false,
				getDeviceId: vi.fn().mockResolvedValue('cam'),
				restartTrack: vi.fn().mockRejectedValue(new Error('busy')),
			},
		} as unknown as LocalTrackPublication);
		const onError = vi.fn();

		const wrapper = inRoom(VideoQualitySelect, { kind: 'send', onError }, room);
		await wrapper.findAll('button')[0]!.trigger('click');
		await flushPromises();

		expect(onError).toHaveBeenCalledWith(new Error('busy'));
	});
});

describe('pagination', () => {
	it('PaginationIndicator marks the current page', () => {
		const wrapper = mount(PaginationIndicator, { props: { totalPageCount: 3, currentPage: 2 } });
		const dots = wrapper.findAll('span');
		expect(dots).toHaveLength(3);
		expect(dots[1]?.attributes('data-lk-active')).toBeDefined();
		expect(dots[0]?.attributes('data-lk-active')).toBeUndefined();
	});

	it('PaginationControl shows the counts and emits page changes', async () => {
		const wrapper = mount(PaginationControl, {
			props: { totalPageCount: 3, currentPage: 2, prevCount: 9, nextCount: 4 },
		});
		const prev = wrapper.get('.lk-pagination-prev');
		const next = wrapper.get('.lk-pagination-next');

		expect(prev.text()).toBe('Other participants (9)');
		expect(prev.attributes('aria-label')).toBe('Previous page, Other participants (9)');
		expect(next.text()).toBe('Other participants (4)');
		expect(next.attributes('aria-label')).toBe('Next page, Other participants (4)');

		await next.trigger('click');
		await prev.trigger('click');
		expect(wrapper.emitted('next')).toHaveLength(1);
		expect(wrapper.emitted('prev')).toHaveLength(1);
	});

	it('PaginationControl shows only the label without counts', () => {
		const wrapper = mount(PaginationControl, {
			props: { totalPageCount: 2, currentPage: 1, label: 'More people' },
		});

		expect(wrapper.find('.lk-pagination-prev').exists()).toBe(false);
		expect(wrapper.get('.lk-pagination-next').text()).toBe('More people');
	});

	it('PaginationControl moves the focus to the button that is left', async () => {
		const page = ref<number>(1);
		const wrapper = mount(
			() =>
				h(PaginationControl, {
					totalPageCount: 2,
					currentPage: page.value,
					onNext: () => (page.value = 2),
					onPrev: () => (page.value = 1),
				}),
			{ attachTo: document.body },
		);

		await wrapper.get('.lk-pagination-next').trigger('click');
		await nextTick();
		expect(document.activeElement).toBe(wrapper.get('.lk-pagination-prev').element);

		await wrapper.get('.lk-pagination-prev').trigger('click');
		await nextTick();
		expect(document.activeElement).toBe(wrapper.get('.lk-pagination-next').element);
		wrapper.unmount();
	});
});
