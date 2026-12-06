import * as componentsCore from '@livekit/components-core';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import {
	ConnectionState,
	Participant,
	ParticipantEvent,
	Room,
	RoomEvent,
	Track,
	type LocalAudioTrack,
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
	StartMediaButton,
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

function setState(room: Room, state: ConnectionState): void {
	Object.defineProperty(room, 'state', { value: state, configurable: true });
	room.emit(RoomEvent.ConnectionStateChanged, state);
}

/** A room in a browser that plays, or blocks, the audio and the video until the user allows them. */
function roomThatPlays(media: { audio: boolean; video: boolean }): Room {
	const room = new Room();

	vi.spyOn(room, 'canPlaybackAudio', 'get').mockImplementation(() => media.audio);
	vi.spyOn(room, 'canPlaybackVideo', 'get').mockImplementation(() => media.video);
	vi.spyOn(room, 'startAudio').mockResolvedValue(undefined);
	vi.spyOn(room, 'startVideo').mockResolvedValue(undefined);

	return room;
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

	it('does not turn the microphone on again when the capture options change', async () => {
		const room = new Room();
		const setMicrophone = vi
			.spyOn(room.localParticipant, 'setMicrophoneEnabled')
			.mockResolvedValue(undefined);
		const deviceId = ref<string>('mic-a');
		mount(RoomContextProvider, {
			props: { room },
			slots: {
				default: () =>
					h(TrackToggle, {
						source: Track.Source.Microphone,
						initialState: true,
						captureOptions: { deviceId: deviceId.value },
					}),
			},
		});
		await flushPromises();

		deviceId.value = 'mic-b';
		await flushPromises();

		expect(setMicrophone).toHaveBeenCalledExactlyOnceWith(true, { deviceId: 'mic-a' }, undefined);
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

	it('follows the connection of the room', async () => {
		const room = new Room();
		const wrapper = inRoom(DisconnectButton, {}, room);

		setState(room, ConnectionState.Connecting);
		await nextTick();
		expect(wrapper.get('button').attributes('disabled')).toBeUndefined();

		setState(room, ConnectionState.Reconnecting);
		await nextTick();
		expect(wrapper.get('button').attributes('disabled')).toBeUndefined();

		setState(room, ConnectionState.Disconnected);
		await nextTick();
		expect(wrapper.get('button').attributes('disabled')).toBeDefined();
	});

	it('disconnects the room and stops its tracks on click', async () => {
		const room = new Room();
		const disconnect = vi.spyOn(room, 'disconnect').mockResolvedValue(undefined);
		const wrapper = inRoom(DisconnectButton, {}, room);
		setState(room, ConnectionState.Connected);
		await nextTick();

		await wrapper.get('button').trigger('click');

		expect(disconnect).toHaveBeenCalledExactlyOnceWith(true);
	});

	it('keeps the tracks on request, also when the prop changes after the mount', async () => {
		const room = new Room();
		const disconnect = vi.spyOn(room, 'disconnect').mockResolvedValue(undefined);
		const stopTracks = ref(true);
		const wrapper = mount(RoomContextProvider, {
			props: { room },
			slots: { default: () => h(DisconnectButton, { stopTracks: stopTracks.value }) },
		});
		setState(room, ConnectionState.Connected);
		stopTracks.value = false;
		await nextTick();

		await wrapper.get('button').trigger('click');

		expect(disconnect).toHaveBeenCalledExactlyOnceWith(false);
	});

	it('renders its slot', () => {
		const wrapper = mount(RoomContextProvider, {
			props: { room: new Room() },
			slots: { default: () => h(DisconnectButton, null, { default: () => 'Hang up' }) },
		});

		expect(wrapper.get('button').text()).toBe('Hang up');
	});
});

describe('StartAudio', () => {
	it('is not there while the browser plays the audio', () => {
		const wrapper = inRoom(StartAudio, {}, roomThatPlays({ audio: true, video: true }));

		expect(wrapper.find('button').exists()).toBe(false);
	});

	it('shows while the browser blocks the audio, and starts it on click', async () => {
		const room = roomThatPlays({ audio: false, video: true });
		const wrapper = inRoom(StartAudio, {}, room);
		const button = wrapper.get('button');

		expect(button.text()).toBe('Allow Audio');
		expect(button.classes()).toEqual(['lk-button', 'lk-start-audio-button']);

		await button.trigger('click');

		expect(room.startAudio).toHaveBeenCalledOnce();
	});

	it('goes away when the audio plays, and comes back when the browser blocks it again', async () => {
		const media = { audio: false, video: true };
		const room = roomThatPlays(media);
		const wrapper = inRoom(StartAudio, {}, room);

		media.audio = true;
		room.emit(RoomEvent.AudioPlaybackStatusChanged, true);
		await nextTick();
		expect(wrapper.find('button').exists()).toBe(false);

		media.audio = false;
		room.emit(RoomEvent.AudioPlaybackStatusChanged, false);
		await nextTick();
		expect(wrapper.find('button').exists()).toBe(true);
	});

	it('takes its text from the label, and from the slot over the label', () => {
		const room = roomThatPlays({ audio: false, video: true });
		const labelled = inRoom(StartAudio, { label: 'Play' }, room);
		const slotted = mount(RoomContextProvider, {
			props: { room },
			slots: { default: () => h(StartAudio, { label: 'Play' }, { default: () => 'Unmute all' }) },
		});

		expect(labelled.get('button').text()).toBe('Play');
		expect(slotted.get('button').text()).toBe('Unmute all');
	});

	it('uses the room of its prop outside a room, without the classes on request', async () => {
		const room = roomThatPlays({ audio: false, video: true });
		const wrapper = mount(StartAudio, { props: { room, unstyled: true } });

		expect(wrapper.get('button').classes()).toEqual([]);

		await wrapper.get('button').trigger('click');

		expect(room.startAudio).toHaveBeenCalledOnce();
	});
});

describe('StartMediaButton', () => {
	it('is not there while the browser plays the audio and the video', () => {
		const wrapper = inRoom(StartMediaButton, {}, roomThatPlays({ audio: true, video: true }));

		expect(wrapper.find('button').exists()).toBe(false);
	});

	it('asks for the audio while the audio is blocked, with or without the video', () => {
		const onlyAudio = inRoom(StartMediaButton, {}, roomThatPlays({ audio: false, video: true }));
		const both = inRoom(StartMediaButton, {}, roomThatPlays({ audio: false, video: false }));

		expect(onlyAudio.get('button').text()).toBe('Start Audio');
		expect(both.get('button').text()).toBe('Start Audio');
		expect(both.get('button').classes()).toEqual(['lk-button', 'lk-start-media-button']);
	});

	it('asks for the video when only the video is blocked', () => {
		const wrapper = inRoom(StartMediaButton, {}, roomThatPlays({ audio: true, video: false }));

		expect(wrapper.get('button').text()).toBe('Start Video');
	});

	it('starts the audio and then the video on click', async () => {
		const room = roomThatPlays({ audio: false, video: false });
		const order: string[] = [];
		vi.mocked(room.startAudio).mockImplementation(() => {
			order.push('audio');

			return Promise.resolve();
		});
		vi.mocked(room.startVideo).mockImplementation(() => {
			order.push('video');

			return Promise.resolve();
		});
		const wrapper = inRoom(StartMediaButton, {}, room);

		await wrapper.get('button').trigger('click');
		await flushPromises();

		expect(order).toEqual(['audio', 'video']);
	});

	it('starts the video in the same click, before the audio answers', async () => {
		const room = roomThatPlays({ audio: false, video: false });
		vi.mocked(room.startAudio).mockReturnValue(new Promise<void>(() => {}));
		const wrapper = inRoom(StartMediaButton, {}, room);

		await wrapper.get('button').trigger('click');

		expect(room.startVideo).toHaveBeenCalledOnce();
	});

	it('starts the video also when the audio can not start, and reports the error once', async () => {
		const room = roomThatPlays({ audio: false, video: false });
		const failure = new Error('NotAllowedError');
		const errorHandler = vi.fn();
		vi.mocked(room.startAudio).mockRejectedValue(failure);
		const wrapper = mount(RoomContextProvider, {
			props: { room },
			slots: { default: () => h(StartMediaButton) },
			global: { config: { errorHandler } },
		});

		await wrapper.get('button').trigger('click');
		await flushPromises();

		expect(room.startVideo).toHaveBeenCalledOnce();
		expect(errorHandler).toHaveBeenCalledOnce();
		expect(errorHandler.mock.calls[0]?.[0]).toBe(failure);
	});

	it('stays until the audio and the video both play', async () => {
		const media = { audio: false, video: false };
		const room = roomThatPlays(media);
		const wrapper = inRoom(StartMediaButton, {}, room);

		media.audio = true;
		room.emit(RoomEvent.AudioPlaybackStatusChanged, true);
		await nextTick();
		expect(wrapper.get('button').text()).toBe('Start Video');

		media.video = true;
		room.emit(RoomEvent.VideoPlaybackStatusChanged, true);
		await nextTick();
		expect(wrapper.find('button').exists()).toBe(false);
	});

	it('takes its text from the label, and gives its slot what is blocked', () => {
		const room = roomThatPlays({ audio: true, video: false });
		const labelled = inRoom(StartMediaButton, { label: 'Play' }, room);
		const slotted = mount(RoomContextProvider, {
			props: { room },
			slots: {
				default: () => {
					return h(StartMediaButton, null, {
						default: (blocked: { canPlayAudio: boolean; canPlayVideo: boolean }) => {
							return `audio ${blocked.canPlayAudio}, video ${blocked.canPlayVideo}`;
						},
					});
				},
			},
		});

		expect(labelled.get('button').text()).toBe('Play');
		expect(slotted.get('button').text()).toBe('audio true, video false');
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

	it('marks and reports the device that a track outside a room was switched to', async () => {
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
		let deviceId = 'a';
		const track = {
			setDeviceId: vi.fn((constraint: ConstrainDOMString) => {
				deviceId = typeof constraint === 'object' && 'exact' in constraint ? 'b' : deviceId;

				return Promise.resolve(true);
			}),
			getDeviceId: () => Promise.resolve(deviceId),
			mediaStreamTrack: { label: 'Mic' },
		} as unknown as LocalAudioTrack;
		const wrapper = mount(MediaDeviceSelect, { props: { kind: 'audioinput', track } });
		await flushPromises();

		await wrapper.findAll('li')[1]!.get('button').trigger('click');
		await flushPromises();

		expect(track.setDeviceId).toHaveBeenCalledWith({ exact: 'b' });
		expect(wrapper.findAll('li')[1]!.attributes('data-lk-active')).toBe('true');
		expect(wrapper.emitted('update:activeDeviceId')?.at(-1)).toEqual(['b']);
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
		expect(items.map((item) => item.text())).toEqual(['High', 'Medium', 'Low']);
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

	it('marks high for the quality high, as for auto', () => {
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
		expect(buttons.map((button) => button.text())).toEqual(['Auto', '1080p', '720p', '360p']);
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
