import type { ReceivedChatMessage } from '@livekit/components-core';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import {
	Participant,
	ParticipantEvent,
	Room,
	RoomEvent,
	Track,
	type LocalTrackPublication,
	type RemoteParticipant,
} from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { defineComponent, h, nextTick, ref, type Component, type ShallowRef } from 'vue';

import {
	AudioConference,
	Chat,
	ControlBar,
	MediaDeviceMenu,
	MessagesProvider,
	PreJoin,
	RoomContextProvider,
	TrackToggle,
	VideoConference,
	VoiceAssistantControlBar,
} from '#/components/index.ts';
import type * as UseChatModule from '#/composables/useChat.ts';
import type { LayoutContext } from '#/context/layout.context.ts';
import { useProvideLayoutContext } from '#/context/layout.context.ts';

import { addRemote, allowRaisedHand, lowerHandOf, raiseHandOf } from '../../../test/raised-hand.ts';

function remote(identity: string, name: string): RemoteParticipant {
	return { identity, name, attributes: {} } as unknown as RemoteParticipant;
}

function author(name: string): Record<string, unknown> {
	return { author: { name }, source: 'Slack' };
}

interface ChatHandle {
	readonly addMessage: (message: unknown) => void;
}

interface MountedInRoom {
	readonly wrapper: VueWrapper;
	readonly layout: () => LayoutContext;
}

const chat = vi.hoisted(() => ({
	messages: undefined as unknown,
	send: undefined as unknown,
	addMessage: undefined as unknown,
}));

vi.mock('#/composables/useChat.ts', async (importOriginal) => {
	const { ref: vueRef, shallowRef: vueShallowRef } = await import('vue');
	const actual = await importOriginal<typeof UseChatModule>();
	return {
		...actual,
		useChat: () => {
			chat.messages = vueShallowRef<ReceivedChatMessage[]>([]);
			chat.send = vi.fn().mockResolvedValue(undefined);
			chat.addMessage = vi.fn();
			return {
				chatMessages: chat.messages,
				isSending: vueRef(false),
				send: chat.send,
				addMessage: chat.addMessage,
			};
		},
	};
});

const chime = vi.hoisted(() => ({ play: vi.fn() }));

vi.mock('#/internal/chime.ts', () => ({ useChime: () => chime }));

function sendMock(): Mock<(message: string) => Promise<void>> {
	return chat.send as Mock<(message: string) => Promise<void>>;
}

function messages(): ShallowRef<ReceivedChatMessage[]> {
	return chat.messages as ShallowRef<ReceivedChatMessage[]>;
}

function message(id: string, from: Participant, timestamp: number): ReceivedChatMessage {
	return { id, from, timestamp, message: `message ${id}` };
}

function mountInRoom(
	child: () => ReturnType<typeof h>,
	room = new Room(),
	attachTo?: HTMLElement,
): MountedInRoom {
	let layout!: ShallowRef<LayoutContext>;
	const Host = defineComponent({
		setup() {
			layout = useProvideLayoutContext();
			return child;
		},
	});
	const wrapper = mount(RoomContextProvider, {
		props: { room },
		slots: { default: () => h(Host) },
		attachTo,
	});
	const mounted: MountedInRoom = { wrapper, layout: () => layout.value };

	return mounted;
}

function inRoom(
	component: Component,
	props: Record<string, unknown> = {},
	room = new Room(),
	attachTo?: HTMLElement,
): MountedInRoom {
	return mountInRoom(() => h(component, props), room, attachTo);
}

describe('Chat', () => {
	it('renders the header, the close toggle and the form', () => {
		const { wrapper } = inRoom(Chat);
		expect(wrapper.get('.lk-chat-header').text()).toContain('Messages');
		expect(wrapper.find('.lk-chat-header .lk-chat-toggle').exists()).toBe(true);
		expect(wrapper.get('.lk-chat-form-input').attributes('placeholder')).toBe('Enter a message...');
	});

	it('groups consecutive messages from one sender', async () => {
		const { wrapper } = inRoom(Chat);
		const ada = new Participant('PA_ada', 'ada', 'Ada');
		const bob = new Participant('PA_bob', 'bob', 'Bob');
		messages().value = [message('1', ada, 1000), message('2', ada, 2000), message('3', bob, 3000)];
		await nextTick();

		const entries = wrapper.findAll('.lk-chat-entry');
		expect(entries).toHaveLength(3);
		expect(entries[0]!.find('.lk-participant-name').exists()).toBe(true);
		expect(entries[1]!.find('.lk-participant-name').exists()).toBe(false);
		expect(entries[2]!.find('.lk-participant-name').exists()).toBe(true);
	});

	it('sends the trimmed draft and clears it', async () => {
		const { wrapper } = inRoom(Chat);
		const input = wrapper.get<HTMLTextAreaElement>('.lk-chat-form-input');
		await input.setValue('  hello  ');
		await wrapper.get('form').trigger('submit');
		await flushPromises();

		expect(chat.send).toHaveBeenCalledWith('hello');
		expect(input.element.value).toBe('');
	});

	it('sends on Enter and keeps a new line on Shift+Enter', async () => {
		const { wrapper } = inRoom(Chat);
		const input = wrapper.get<HTMLTextAreaElement>('.lk-chat-form-input');
		expect(input.element.tagName).toBe('TEXTAREA');

		await input.setValue('first');
		await input.trigger('keydown', { key: 'Enter', shiftKey: true });
		await flushPromises();
		expect(chat.send).not.toHaveBeenCalled();

		await input.trigger('keydown', { key: 'Enter' });
		await flushPromises();
		expect(chat.send).toHaveBeenCalledWith('first');
	});

	it('keeps the draft and emits sendError when the message fails to send', async () => {
		const { wrapper } = inRoom(Chat);
		const failure = new Error('closed');
		sendMock().mockRejectedValueOnce(failure);
		const input = wrapper.get<HTMLTextAreaElement>('.lk-chat-form-input');

		await input.setValue('lost');
		await wrapper.get('form').trigger('submit');
		await flushPromises();

		expect(input.element.value).toBe('lost');
		expect(wrapper.findComponent(Chat).emitted('sendError')).toEqual([[failure]]);
	});

	it('shows the empty state until the first message', async () => {
		const { wrapper } = inRoom(Chat);
		expect(wrapper.find('.lk-chat-empty').text()).toContain('No messages yet');
		expect(wrapper.find('.lk-chat-messages').exists()).toBe(false);

		messages().value = [message('1', new Participant('PA_ada', 'ada'), 1000)];
		await nextTick();
		expect(wrapper.find('.lk-chat-empty').exists()).toBe(false);
		expect(wrapper.findAll('.lk-chat-entry')).toHaveLength(1);
	});

	it('labels the icon send button and enables it once the draft has text', async () => {
		const { wrapper } = inRoom(Chat);
		const send = wrapper.get('.lk-chat-form-button');
		expect(send.attributes('aria-label')).toBe('Send');
		expect(send.attributes('disabled')).toBeDefined();

		await wrapper.get('.lk-chat-form-input').setValue('hi');
		expect(send.attributes('disabled')).toBeUndefined();
	});

	it('emits send after the room received the message', async () => {
		const { wrapper } = inRoom(Chat);

		await wrapper.get('.lk-chat-form-input').setValue('hello');
		await wrapper.get('form').trigger('submit');
		await flushPromises();

		expect(chat.send).toHaveBeenCalledWith('hello');
		expect(wrapper.findComponent(Chat).emitted('send')).toEqual([['hello']]);
	});

	it('only emits send without sendToRoom, and clears the draft', async () => {
		const { wrapper } = inRoom(Chat, { sendToRoom: false });
		const input = wrapper.get<HTMLTextAreaElement>('.lk-chat-form-input');

		await input.setValue('to slack');
		await wrapper.get('form').trigger('submit');
		await flushPromises();

		expect(chat.send).not.toHaveBeenCalled();
		expect(wrapper.findComponent(Chat).emitted('send')).toEqual([['to slack']]);
		expect(input.element.value).toBe('');
	});

	it('shows an external message with its author and source, grouped by author', async () => {
		const { wrapper } = inRoom(Chat);
		messages().value = [
			{ ...message('1', undefined as never, 1000), from: undefined, ...author('Kim') },
			{ ...message('2', undefined as never, 2000), from: undefined, ...author('Kim') },
			{ ...message('3', undefined as never, 3000), from: undefined, ...author('Lee') },
		] as ReceivedChatMessage[];
		await nextTick();

		const entries = wrapper.findAll('.lk-chat-entry');

		expect(entries.map((entry) => entry.attributes('data-lk-message-origin'))).toEqual([
			'external',
			'external',
			'external',
		]);
		expect(entries[0]!.get('.lk-participant-name').text()).toBe('Kim');
		expect(entries[0]!.get('.lk-chat-entry-source').text()).toBe('Slack');
		expect(entries[1]!.find('.lk-participant-name').exists()).toBe(false);
		expect(entries[2]!.get('.lk-participant-name').text()).toBe('Lee');
	});

	it('adds a message through its exposed addMessage', () => {
		const { wrapper } = inRoom(Chat);
		const input = { message: 'hi', author: { name: 'Bot' } };

		(wrapper.findComponent(Chat).vm as unknown as ChatHandle).addMessage(input);

		expect(chat.addMessage).toHaveBeenCalledWith(input);
	});

	it('counts unread messages while the chat is hidden', async () => {
		const { layout } = inRoom(Chat);
		const ada = new Participant('PA_ada', 'ada');
		messages().value = [message('1', ada, 1000), message('2', ada, 2000)];
		await nextTick();

		expect(layout().widget.state.value.unreadMessages).toBe(2);
	});
});

interface Permissions {
	canPublish: boolean;
	canPublishSources: number[];
	canPublishData: boolean;
}

/** The server gives the local participant these permissions, and says so. */
function setPermissions(room: Room, permissions: Partial<Permissions> = {}): void {
	Object.assign(room.localParticipant, {
		permissions: { canPublish: true, canPublishSources: [], canPublishData: true, ...permissions },
	});
	room.localParticipant.emit(ParticipantEvent.ParticipantPermissionsChanged, undefined);
}

/** A room whose local participant may publish every source. */
function publisherRoom(permissions: Partial<Permissions> = {}): Room {
	const room = new Room();

	setPermissions(room, permissions);

	return room;
}

function trackButtons(wrapper: VueWrapper): (string | undefined)[] {
	return wrapper.findAll('.lk-track-toggle').map((button) => button.attributes('data-lk-source'));
}

function savedChoices(): Record<string, unknown> {
	return JSON.parse(localStorage.getItem('lk-user-choices') ?? '{}') as Record<string, unknown>;
}

function mediaDevice(deviceId: string, kind: MediaDeviceKind, label: string): MediaDeviceInfo {
	return { deviceId, kind, label, groupId: 'group' } as MediaDeviceInfo;
}

function hasRaiseHandButton(raiseHand: boolean | undefined, inside: Room): boolean {
	const { wrapper } = inRoom(ControlBar, { controls: { raiseHand } }, inside);

	return wrapper.find('.lk-raise-hand-toggle').exists();
}

describe('ControlBar', () => {
	it('shows only the leave button without publish permissions', () => {
		const { wrapper } = inRoom(ControlBar);
		expect(wrapper.find('.lk-disconnect-button').exists()).toBe(true);
		expect(wrapper.find('.lk-track-toggle').exists()).toBe(false);
	});

	it('shows the controls the local participant may publish', () => {
		const room = new Room();
		Object.assign(room.localParticipant, {
			permissions: { canPublish: true, canPublishSources: [2], canPublishData: true },
		});
		const { wrapper } = inRoom(ControlBar, { controls: { chat: true } }, room);

		const toggles = wrapper.findAll('.lk-track-toggle');
		expect(toggles).toHaveLength(1);
		expect(toggles[0]!.attributes('data-lk-source')).toBe('microphone');
		expect(wrapper.find('.lk-chat-toggle').exists()).toBe(true);
		expect(wrapper.find('.lk-button-menu').exists()).toBe(true);
	});

	it('shows the raise hand button on request and with the permission', () => {
		const room = new Room();

		allowRaisedHand(room);

		expect(hasRaiseHandButton(true, room)).toBe(true);
		expect(hasRaiseHandButton(undefined, room)).toBe(false);
		expect(hasRaiseHandButton(true, new Room())).toBe(false);

		Object.assign(room.localParticipant, {
			permissions: { canPublish: true, canPublishSources: [], canUpdateMetadata: false },
		});

		expect(hasRaiseHandButton(true, room)).toBe(false);
	});

	it.each([
		['minimal', '', 'Raise hand'],
		['verbose', 'Raise hand', undefined],
		['textOnly', 'Raise hand', undefined],
	])('names the raise hand button in the %s variation', (variation, text, label) => {
		const room = new Room();

		allowRaisedHand(room);

		const { wrapper } = inRoom(ControlBar, { controls: { raiseHand: true }, variation }, room);
		const button = wrapper.get('.lk-raise-hand-toggle');

		expect(button.text()).toBe(text);
		expect(button.attributes('aria-label')).toBe(label);
		expect(button.find('svg').exists()).toBe(variation !== 'textOnly');
	});

	it('renders the device menu slots in the microphone and camera menus', async () => {
		const room = new Room();
		Object.assign(room.localParticipant, {
			permissions: { canPublish: true, canPublishSources: [], canPublishData: true },
		});
		const cameraMenu = vi.fn((props: { track: unknown; close: () => void }) =>
			h('button', { class: 'camera-extra', onClick: props.close }, 'Blur'),
		);
		const { wrapper } = mountInRoom(
			() =>
				h(ControlBar, null, {
					'microphone-menu': () => h('p', { class: 'microphone-extra' }, 'Noise filter'),
					'camera-menu': cameraMenu,
				}),
			room,
		);

		const menus = wrapper.findAll('.lk-device-menu');
		expect(menus).toHaveLength(2);
		expect(menus[0]!.find('.microphone-extra').exists()).toBe(true);
		expect(menus[1]!.find('.camera-extra').exists()).toBe(true);
		expect(cameraMenu).toHaveBeenCalledWith(expect.objectContaining({ track: undefined }));

		const cameraButton = wrapper.findAll('.lk-button-menu')[1]!;
		await cameraButton.trigger('click');
		expect(menus[1]!.attributes('data-lk-open')).toBe('true');

		await menus[1]!.get('.camera-extra').trigger('click');
		expect(menus[1]!.attributes('data-lk-open')).toBe('false');
	});

	it('shows the speaker toggle, and its menu where the browser can pick a speaker', () => {
		const withoutMenu = inRoom(ControlBar).wrapper;
		expect(withoutMenu.get('.lk-audio-output-toggle').attributes('aria-label')).toBe('Speaker');
		expect(withoutMenu.find('.lk-device-menu').exists()).toBe(false);

		Object.defineProperty(HTMLAudioElement.prototype, 'setSinkId', {
			configurable: true,
			value: () => Promise.resolve(),
		});
		const withMenu = inRoom(ControlBar).wrapper;
		Reflect.deleteProperty(HTMLAudioElement.prototype, 'setSinkId');

		const group = withMenu.get('.lk-audio-output-toggle').element.parentElement;
		expect(group?.classList.contains('lk-button-group')).toBe(true);
		expect(withMenu.find('.lk-button-menu[aria-label="Choose a speaker"]').exists()).toBe(true);
	});

	it('hides the speaker on request', () => {
		const { wrapper } = inRoom(ControlBar, { controls: { speaker: false } });
		expect(wrapper.find('.lk-audio-output-toggle').exists()).toBe(false);
	});

	it('renders icon-only buttons with accessible labels by default', () => {
		const room = new Room();
		Object.assign(room.localParticipant, {
			permissions: { canPublish: true, canPublishSources: [], canPublishData: true },
		});
		const { wrapper } = inRoom(ControlBar, { controls: { chat: true } }, room);

		expect(wrapper.get('.lk-control-bar').attributes('data-lk-variation')).toBe('minimal');
		const labels = wrapper
			.findAll('.lk-track-toggle, .lk-chat-toggle, .lk-disconnect-button')
			.map((button) => {
				expect(button.text()).toBe('');
				return button.attributes('aria-label');
			});
		expect(labels).toEqual(['Microphone', 'Camera', 'Chat', 'Leave']);
	});

	it('drops the extra labels when the buttons show text', () => {
		const { wrapper } = inRoom(ControlBar, { variation: 'verbose' });
		const leave = wrapper.get('.lk-disconnect-button');
		expect(leave.text()).toBe('Leave');
		expect(leave.attributes('aria-label')).toBeUndefined();
	});

	it('follows the variation', () => {
		const { wrapper } = inRoom(ControlBar, { variation: 'textOnly' });
		const leave = wrapper.get('.lk-disconnect-button');
		expect(leave.text()).toBe('Leave');
		expect(leave.find('svg').exists()).toBe(false);
	});

	describe('with permissions that restrict, and choices to save', () => {
		beforeEach(() => {
			localStorage.clear();
		});

		it('shows only the camera to a participant that may publish only a camera', () => {
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom({ canPublishSources: [1] }));

			expect(trackButtons(wrapper)).toEqual(['camera']);
		});

		it('shows no track button to a participant that may not publish', () => {
			const room = publisherRoom({ canPublish: false, canPublishSources: [1, 2, 3] });
			const { wrapper } = inRoom(ControlBar, {}, room);

			expect(trackButtons(wrapper)).toEqual([]);
			expect(wrapper.find('.lk-disconnect-button').exists()).toBe(true);
		});

		it('hides the buttons that its props turn off, also with the permission', () => {
			const { wrapper } = inRoom(
				ControlBar,
				{ controls: { microphone: false, leave: false } },
				publisherRoom(),
			);

			expect(trackButtons(wrapper)).toEqual(['camera']);
			expect(wrapper.find('.lk-disconnect-button').exists()).toBe(false);
		});

		it('has no chat button without a request for it', () => {
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom());

			expect(wrapper.find('.lk-chat-toggle').exists()).toBe(false);
		});

		it('has the chat button only with the permission to publish data', async () => {
			const room = publisherRoom({ canPublishData: false });
			const { wrapper } = inRoom(ControlBar, { controls: { chat: true } }, room);
			expect(wrapper.find('.lk-chat-toggle').exists()).toBe(false);
			expect(trackButtons(wrapper)).toEqual(['microphone', 'camera']);

			setPermissions(room, { canPublishData: true });
			await nextTick();
			expect(wrapper.find('.lk-chat-toggle').exists()).toBe(true);

			setPermissions(room, { canPublishData: false });
			await nextTick();
			expect(wrapper.find('.lk-chat-toggle').exists()).toBe(false);
		});

		it('has no chat button on request to hide it, also with the permission', () => {
			const { wrapper } = inRoom(ControlBar, { controls: { chat: false } }, publisherRoom());

			expect(wrapper.find('.lk-chat-toggle').exists()).toBe(false);
		});

		it('follows the permissions that the server changes', async () => {
			const room = new Room();
			const { wrapper } = inRoom(ControlBar, {}, room);
			expect(trackButtons(wrapper)).toEqual([]);

			setPermissions(room);
			await nextTick();
			expect(trackButtons(wrapper)).toEqual(['microphone', 'camera']);

			setPermissions(room, { canPublishSources: [2] });
			await nextTick();
			expect(trackButtons(wrapper)).toEqual(['microphone']);

			setPermissions(room, { canPublish: false });
			await nextTick();
			expect(trackButtons(wrapper)).toEqual([]);
		});

		it('has no screen share button in a browser that can not share the screen', () => {
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom({ canPublishSources: [3] }));

			expect(trackButtons(wrapper)).toEqual([]);
		});

		it('emits the error of the microphone and of the camera with its source', () => {
			const failure = new Error('NotReadableError');
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom());
			const toggles = wrapper.findAllComponents(TrackToggle);
			expect(toggles).toHaveLength(2);

			toggles[0]!.vm.$emit('deviceError', failure);
			toggles[1]!.vm.$emit('deviceError', failure);

			expect(wrapper.findComponent(ControlBar).emitted('deviceError')).toEqual([
				[{ source: Track.Source.Microphone, error: failure }],
				[{ source: Track.Source.Camera, error: failure }],
			]);
		});

		it('saves what the user turns off, and not what the room turns off', () => {
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom());
			const toggles = wrapper.findAllComponents(TrackToggle);
			expect(toggles).toHaveLength(2);

			toggles[0]!.vm.$emit('change', false, false);
			toggles[1]!.vm.$emit('change', false, false);
			expect(savedChoices()).toMatchObject({ audioEnabled: true, videoEnabled: true });

			toggles[0]!.vm.$emit('change', false, true);
			expect(savedChoices()).toMatchObject({ audioEnabled: false, videoEnabled: true });

			toggles[1]!.vm.$emit('change', false, true);
			expect(savedChoices()).toMatchObject({ audioEnabled: false, videoEnabled: false });
		});

		it('saves the devices that the user picks in its menus', () => {
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom());
			const menus = wrapper.findAllComponents(MediaDeviceMenu);
			expect(menus).toHaveLength(2);

			menus[0]!.vm.$emit('activeDeviceChange', 'audioinput', 'mic-2');
			menus[1]!.vm.$emit('activeDeviceChange', 'videoinput', 'cam-2');

			expect(savedChoices()).toMatchObject({ audioDeviceId: 'mic-2', videoDeviceId: 'cam-2' });
		});

		it('saves nothing with saveUserChoices off', () => {
			const { wrapper } = inRoom(ControlBar, { saveUserChoices: false }, publisherRoom());

			wrapper.findAllComponents(TrackToggle)[0]!.vm.$emit('change', false, true);
			wrapper
				.findAllComponents(MediaDeviceMenu)[0]!
				.vm.$emit('activeDeviceChange', 'audioinput', 'mic-2');

			expect(localStorage.getItem('lk-user-choices')).toBeNull();
		});
	});

	describe('in a browser that has media devices and can share the screen', () => {
		let devices: MediaDeviceInfo[];

		beforeEach(() => {
			devices = [];
			Object.defineProperty(navigator, 'mediaDevices', {
				configurable: true,
				value: Object.assign(new EventTarget(), {
					enumerateDevices: () => Promise.resolve(devices),
					getDisplayMedia: vi.fn(),
				}),
			});
		});

		afterEach(() => {
			Reflect.deleteProperty(navigator, 'mediaDevices');
		});

		it('has the screen share button after the microphone and the camera', () => {
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom());

			expect(trackButtons(wrapper)).toEqual(['microphone', 'camera', 'screen_share']);
		});

		it('names the screen share button after what a click does', async () => {
			const { wrapper } = inRoom(ControlBar, { variation: 'verbose' }, publisherRoom());
			const toggle = wrapper.findAllComponents(TrackToggle)[2]!;
			expect(toggle.text()).toBe('Share screen');

			toggle.vm.$emit('change', true, true);
			await nextTick();
			expect(toggle.text()).toBe('Stop screen share');

			toggle.vm.$emit('change', false, false);
			await nextTick();
			expect(toggle.text()).toBe('Share screen');
		});

		it('emits the error of a screen share with its source', () => {
			const failure = new Error('NotAllowedError');
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom({ canPublishSources: [3] }));

			wrapper.findComponent(TrackToggle).vm.$emit('deviceError', failure);

			expect(wrapper.findComponent(ControlBar).emitted('deviceError')).toEqual([
				[{ source: Track.Source.ScreenShare, error: failure }],
			]);
		});

		it('names the device in use in the title of its button, and only the kind without a name', async () => {
			devices = [
				mediaDevice('default', 'audioinput', 'Default - Studio microphone'),
				mediaDevice('mic-2', 'audioinput', 'Headset'),
				mediaDevice('cam-1', 'videoinput', ''),
			];
			const { wrapper } = inRoom(ControlBar, {}, publisherRoom());
			await flushPromises();

			const [microphone, camera] = wrapper.findAll('.lk-track-toggle');

			expect(microphone!.attributes('title')).toBe('Microphone: Studio microphone');
			expect(microphone!.attributes('aria-label')).toBe('Microphone');
			expect(camera!.attributes('title')).toBe('Camera');
		});
	});
});

describe('VoiceAssistantControlBar', () => {
	it('shows only the disconnect button without publish permissions', () => {
		const { wrapper } = inRoom(VoiceAssistantControlBar);
		expect(wrapper.find('.lk-agent-control-bar').exists()).toBe(true);
		expect(wrapper.get('.lk-disconnect-button').text()).toBe('Disconnect');
		expect(wrapper.find('.lk-track-toggle').exists()).toBe(false);
	});

	it('shows the microphone with a bar visualizer and a device menu', () => {
		const room = new Room();
		Object.assign(room.localParticipant, {
			permissions: { canPublish: true, canPublishSources: [], canPublishData: true },
		});
		const { wrapper } = inRoom(VoiceAssistantControlBar, {}, room);

		const toggle = wrapper.get('.lk-track-toggle');
		expect(toggle.attributes('data-lk-source')).toBe('microphone');
		expect(toggle.findAll('.lk-audio-bar')).toHaveLength(7);
		expect(toggle.find('svg').exists()).toBe(false);
		expect(wrapper.find('.lk-button-menu').exists()).toBe(true);
	});

	it('hides the controls the props turn off', () => {
		const room = new Room();
		Object.assign(room.localParticipant, {
			permissions: { canPublish: true, canPublishSources: [], canPublishData: true },
		});
		const { wrapper } = inRoom(
			VoiceAssistantControlBar,
			{ controls: { microphone: false, leave: false } },
			room,
		);

		expect(wrapper.find('.lk-track-toggle').exists()).toBe(false);
		expect(wrapper.find('.lk-disconnect-button').exists()).toBe(false);
	});
});

describe('MediaDeviceMenu', () => {
	beforeEach(() => {
		Object.defineProperty(navigator, 'mediaDevices', {
			configurable: true,
			value: {
				enumerateDevices: vi.fn().mockResolvedValue([]),
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			},
		});
	});

	it('toggles the open model and lists both kinds without a kind', async () => {
		const open = ref<boolean>(false);
		const { wrapper } = mountInRoom(() =>
			h(MediaDeviceMenu, {
				open: open.value,
				'onUpdate:open': (value: boolean) => (open.value = value),
			}),
		);
		expect(wrapper.findAll('.lk-device-menu-heading').map((el) => el.text())).toEqual([
			'Audio inputs',
			'Video inputs',
		]);

		await wrapper.get('.lk-button-menu').trigger('click');
		expect(open.value).toBe(true);
		expect(wrapper.get('.lk-device-menu').attributes('data-lk-open')).toBe('true');
	});

	it('closes on Escape and on a click outside, and returns the focus', async () => {
		const { wrapper } = inRoom(MediaDeviceMenu, { kind: 'audioinput' }, undefined, document.body);
		const toggle = wrapper.get<HTMLButtonElement>('.lk-button-menu');
		const menu = wrapper.get<HTMLDivElement>('.lk-device-menu');
		menu.element.tabIndex = -1;

		await toggle.trigger('click');
		menu.element.focus();
		await menu.trigger('keydown', { key: 'Escape' });
		expect(menu.attributes('data-lk-open')).toBe('false');
		expect(document.activeElement).toBe(toggle.element);

		await toggle.trigger('click');
		await menu.trigger('click');
		expect(menu.attributes('data-lk-open')).toBe('true');

		document.body.click();
		await nextTick();
		expect(menu.attributes('data-lk-open')).toBe('false');
		wrapper.unmount();
	});

	it('renders the prepend and append slots around the devices', () => {
		const prepend = vi.fn(() => h('p', { class: 'menu-start' }, 'Start'));
		const { wrapper } = mountInRoom(() =>
			h(
				MediaDeviceMenu,
				{ kind: 'videoinput' },
				{ prepend, append: () => h('p', { class: 'menu-end' }, 'End') },
			),
		);
		const menu = wrapper.get('.lk-device-menu');
		const children = [...menu.element.children];

		expect(children.at(0)?.classList.contains('menu-start')).toBe(true);
		expect(children.at(-1)?.classList.contains('menu-end')).toBe(true);
		expect(prepend).toHaveBeenCalledWith(expect.objectContaining({ kind: 'videoinput' }));
	});

	it('leaves the menu out when disabled', () => {
		const { wrapper } = inRoom(MediaDeviceMenu, { disabled: true });
		expect(wrapper.find('.lk-device-menu').exists()).toBe(false);
		expect(wrapper.get('button').attributes('disabled')).toBeDefined();
	});
});

vi.mock('livekit-client', async (importOriginal) => {
	const actual = await importOriginal<object>();

	return { ...actual, createLocalTracks: vi.fn().mockResolvedValue([]) };
});

describe('PreJoin', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('enables the join button once the username is set and submits the choices', async () => {
		const wrapper = mount(PreJoin, {
			props: { persistUserChoices: false, defaults: { videoEnabled: false, audioEnabled: false } },
		});
		const join = wrapper.get('.lk-join-button');
		expect(join.attributes('disabled')).toBeDefined();

		await wrapper.get('input[name="username"]').setValue('ada');
		expect(join.attributes('disabled')).toBeUndefined();

		await wrapper.get('form').trigger('submit');
		expect(wrapper.emitted('submit')?.[0]?.[0]).toMatchObject({
			username: 'ada',
			videoEnabled: false,
			audioEnabled: false,
		});
	});

	it('has the preview with the devices next to the name and the join button', () => {
		const wrapper = mount(PreJoin, { props: { persistUserChoices: false } });
		const columns = wrapper.get('.lk-prejoin-layout').element.children;

		expect([...columns].map((column) => column.className)).toEqual([
			'lk-prejoin-preview',
			'lk-username-container',
		]);
		expect(wrapper.get('.lk-prejoin-preview').find('.lk-button-group-container').exists()).toBe(
			true,
		);
		expect(wrapper.get('.lk-username-container').find('.lk-join-button').exists()).toBe(true);
	});

	it.each([
		[0, 'No one else is here'],
		[1, '1 person is in the room'],
		[4, '4 people are in the room'],
	])('says how many participants are in the room: %i', (participantCount, text) => {
		const wrapper = mount(PreJoin, { props: { persistUserChoices: false, participantCount } });

		expect(wrapper.get('.lk-prejoin-participants').text()).toBe(text);
	});

	it('says nothing about the participants without a count', () => {
		const wrapper = mount(PreJoin, { props: { persistUserChoices: false } });

		expect(wrapper.find('.lk-prejoin-participants').exists()).toBe(false);
	});

	it('uses the plural rule of the language for the participants', () => {
		const wrapper = mount(MessagesProvider, {
			props: {
				messages: { 'prejoin.participants.other': '{count}人が参加しています' },
				locale: 'ja',
			},
			slots: {
				default: () => h(PreJoin, { persistUserChoices: false, participantCount: 1 }),
			},
		});

		// Japanese has one form for every count.
		expect(wrapper.get('.lk-prejoin-participants').text()).toBe('1人が参加しています');
	});

	it('submits the speaker choices', async () => {
		const wrapper = mount(PreJoin, {
			props: {
				persistUserChoices: false,
				defaults: {
					username: 'ada',
					videoEnabled: false,
					audioEnabled: false,
					audioOutputDeviceId: 'headset',
				},
			},
		});

		await wrapper.get('.lk-audio-output-toggle').trigger('click');
		await wrapper.get('form').trigger('submit');

		expect(wrapper.emitted('submit')?.[0]?.[0]).toMatchObject({
			audioOutputEnabled: false,
			audioOutputDeviceId: 'headset',
		});
	});

	it('submits the video quality of the settings', async () => {
		const wrapper = mount(PreJoin, {
			attachTo: document.body,
			props: {
				persistUserChoices: false,
				defaults: {
					username: 'ada',
					videoEnabled: false,
					audioEnabled: false,
					sendResolution: '720p',
				},
			},
		});
		const toggle = wrapper.get('.lk-prejoin-settings');
		const menu = wrapper.get('.lk-video-container .lk-device-menu');

		expect(menu.get('[aria-label="Video you send"] [aria-current]').text()).toBe('720p');

		await toggle.trigger('click');
		expect(toggle.attributes('aria-expanded')).toBe('true');
		expect(menu.attributes('data-lk-open')).toBe('true');

		await menu.findAll('[aria-label="Video you receive"] button')[2]!.trigger('click');
		await menu.trigger('keydown', { key: 'Escape' });
		expect(menu.attributes('data-lk-open')).toBe('false');

		await wrapper.get('form').trigger('submit');
		expect(wrapper.emitted('submit')?.[0]?.[0]).toMatchObject({
			receiveQuality: 'low',
			sendResolution: '720p',
		});
		wrapper.unmount();
	});

	it('hides the settings button', () => {
		const wrapper = mount(PreJoin, {
			props: {
				persistUserChoices: false,
				settingsButton: false,
				defaults: { videoEnabled: false, audioEnabled: false },
			},
		});

		expect(wrapper.find('.lk-prejoin-settings').exists()).toBe(false);
		expect(wrapper.find('.lk-video-container .lk-device-menu').exists()).toBe(false);
	});

	it('names each device, and falls back to the labels', async () => {
		const devices = [
			{ deviceId: 'default', kind: 'audiooutput', label: 'Default - Desk Speakers', groupId: '' },
			{ deviceId: 'cam', kind: 'videoinput', label: 'Studio Camera', groupId: '' },
		];
		Object.defineProperty(navigator, 'mediaDevices', {
			configurable: true,
			value: {
				enumerateDevices: vi.fn().mockResolvedValue(devices),
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			},
		});
		const wrapper = mount(PreJoin, {
			props: {
				persistUserChoices: false,
				micLabel: 'Mic',
				defaults: { videoEnabled: false, audioEnabled: false, videoDeviceId: 'cam' },
			},
		});
		await flushPromises();
		Reflect.deleteProperty(navigator, 'mediaDevices');

		const names = wrapper.findAll('.lk-device-label').map((label) => label.text());
		expect(names).toEqual(['Mic', 'Studio Camera', 'Desk Speakers']);
		expect(wrapper.get('[data-lk-kind="video"] .lk-track-toggle').attributes('title')).toBe(
			'Studio Camera',
		);
	});

	it('takes a custom validation', () => {
		const wrapper = mount(PreJoin, {
			props: { persistUserChoices: false, validate: () => true, defaults: { videoEnabled: false } },
		});
		expect(wrapper.get('.lk-join-button').attributes('disabled')).toBeUndefined();
	});

	it('shows the placeholder while the camera is off', () => {
		const wrapper = mount(PreJoin, {
			props: { persistUserChoices: false, defaults: { videoEnabled: false, audioEnabled: false } },
		});
		expect(wrapper.find('.lk-camera-off-note').exists()).toBe(true);
		expect(wrapper.find('video').exists()).toBe(false);
	});
});

describe('VideoConference', () => {
	it('renders the grid, the control bar and a hidden chat', () => {
		const { wrapper } = inRoom(VideoConference);
		expect(wrapper.find('.lk-video-conference .lk-grid-layout').exists()).toBe(true);
		expect(wrapper.find('.lk-control-bar').exists()).toBe(true);
		expect(wrapper.get('.lk-chat').attributes('data-lk-open')).toBe('false');
	});

	it('renders the video quality in the settings', () => {
		const { wrapper } = inRoom(VideoConference);

		expect(wrapper.find('.lk-control-bar .lk-settings-toggle').exists()).toBe(true);
		expect(
			wrapper.findAll('.lk-settings-menu-modal ul').map((list) => list.attributes('aria-label')),
		).toEqual(['Video you receive', 'Video you send']);
	});

	it('replaces the video quality with the settings slot', () => {
		const { wrapper } = mountInRoom(() =>
			h(VideoConference, null, { settings: () => h('p', { class: 'settings' }, 'Settings') }),
		);
		expect(wrapper.find('.lk-settings-menu-modal .settings').exists()).toBe(true);
		expect(wrapper.find('.lk-settings-menu-modal .lk-video-quality-select').exists()).toBe(false);
	});

	it('has no settings without the settings button', () => {
		const { wrapper } = inRoom(VideoConference, { settingsButton: false });

		expect(wrapper.find('.lk-settings-toggle').exists()).toBe(false);
		expect(wrapper.find('.lk-settings-menu-modal').exists()).toBe(false);
	});

	it('closes the settings on a click outside', async () => {
		const { wrapper } = inRoom(VideoConference, {}, undefined, document.body);
		const modal = wrapper.get('.lk-settings-menu-modal');

		await wrapper.get('.lk-settings-toggle').trigger('click');
		expect(modal.attributes('style')).toContain('display: block');

		await modal.trigger('click');
		expect(modal.attributes('style')).toContain('display: block');

		await wrapper.get('.lk-video-conference').trigger('click');
		expect(modal.attributes('style')).toContain('display: none');

		await wrapper.get('.lk-settings-toggle').trigger('click');
		await wrapper.get('.lk-settings-toggle').trigger('click');
		expect(modal.attributes('style')).toContain('display: none');
		wrapper.unmount();
	});

	it('moves the focus to the settings and back', async () => {
		const { wrapper } = inRoom(VideoConference, {}, undefined, document.body);
		const toggle = wrapper.get<HTMLButtonElement>('.lk-settings-toggle');
		const modal = wrapper.get('.lk-settings-menu-modal');

		toggle.element.focus();
		await toggle.trigger('click');
		expect(document.activeElement).toBe(modal.element);

		await modal.trigger('keydown', { key: 'Escape' });
		expect(document.activeElement).toBe(toggle.element);
		wrapper.unmount();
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
		const onDeviceError = vi.fn();
		const { wrapper } = mountInRoom(() => h(VideoConference, { onDeviceError }), room);

		await wrapper.get('[aria-label="Video you send"] button').trigger('click');
		await flushPromises();

		expect(onDeviceError).toHaveBeenCalledExactlyOnceWith({
			source: Track.Source.Camera,
			error: new Error('busy'),
		});
	});

	it('opens the settings from the control bar and closes them on Escape', async () => {
		const { wrapper } = mountInRoom(() =>
			h(VideoConference, null, { settings: () => h('p', 'Settings') }),
		);
		const modalStyle = (): string | undefined =>
			wrapper.get('.lk-settings-menu-modal').attributes('style');
		expect(modalStyle()).toContain('display: none');

		await wrapper.get('.lk-settings-toggle').trigger('click');
		expect(modalStyle()).toContain('display: block');

		await wrapper.get('.lk-settings-menu-modal').trigger('keydown', { key: 'Escape' });
		expect(modalStyle()).toContain('display: none');
	});

	it('forwards the camera menu and controls slots to the control bar', () => {
		const room = new Room();
		Object.assign(room.localParticipant, {
			permissions: { canPublish: true, canPublishSources: [], canPublishData: true },
		});
		const { wrapper } = mountInRoom(
			() =>
				h(VideoConference, null, {
					'camera-menu': () => h('p', { class: 'camera-extra' }, 'Blur'),
					controls: () => h('button', { class: 'custom-control' }, 'Raise hand'),
				}),
			room,
		);

		expect(wrapper.find('.lk-control-bar .lk-device-menu .camera-extra').exists()).toBe(true);
		expect(wrapper.find('.lk-control-bar .custom-control').exists()).toBe(true);
	});
});

describe.each([
	['VideoConference', VideoConference],
	['AudioConference', AudioConference],
])('the raised hand in %s', (_name, conference) => {
	it('has a button', () => {
		const room = new Room();

		allowRaisedHand(room);

		expect(inRoom(conference, {}, room).wrapper.find('.lk-raise-hand-toggle').exists()).toBe(true);
	});

	it('hides the button on request', () => {
		const room = new Room();

		allowRaisedHand(room);

		const { wrapper } = inRoom(conference, { raiseHandButton: false }, room);

		expect(wrapper.find('.lk-raise-hand-toggle').exists()).toBe(false);
	});

	it('emits the error of a change that fails', async () => {
		const room = new Room();
		const error = new Error('no permission');
		const onRaiseHandError = vi.fn();

		allowRaisedHand(room).mockRejectedValueOnce(error);

		const { wrapper } = inRoom(conference, { onRaiseHandError }, room);

		await wrapper.get('.lk-raise-hand-toggle').trigger('click');
		await flushPromises();

		expect(onRaiseHandError).toHaveBeenCalledExactlyOnceWith(error);
	});

	it('emits a hand that goes up, also without the header', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada', 'Ada');
		const onHandRaised = vi.fn();

		inRoom(conference, { roomHeader: false, onHandRaised }, room);
		raiseHandOf(room, ada, 10);

		expect(onHandRaised).toHaveBeenCalledExactlyOnceWith({ participant: ada, raisedAt: 10 });
	});

	it('plays a sound for a hand that goes up, on request', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada', 'Ada');

		chime.play.mockClear();
		inRoom(conference, {}, room);
		raiseHandOf(room, ada, 10);

		expect(chime.play).not.toHaveBeenCalled();

		lowerHandOf(room, ada);
		inRoom(conference, { raisedHandSound: true }, room);
		raiseHandOf(room, ada, 20);

		expect(chime.play).toHaveBeenCalledOnce();
	});
});

describe('AudioConference', () => {
	it('renders the stage and an audio-only control bar', () => {
		const { wrapper } = inRoom(AudioConference);
		expect(wrapper.find('.lk-audio-conference-stage').exists()).toBe(true);
		expect(wrapper.find('.lk-control-bar').exists()).toBe(true);
		expect(wrapper.find('.lk-chat').attributes('data-lk-open')).toBe('false');
		expect(wrapper.find('.lk-chat-toggle').exists()).toBe(true);
		expect(wrapper.find('[data-lk-source="camera"]').exists()).toBe(false);
	});

	it('opens the chat from the control bar', async () => {
		const { wrapper } = inRoom(AudioConference);

		await wrapper.find('.lk-chat-toggle').trigger('click');

		expect(wrapper.find('.lk-chat').attributes('data-lk-open')).toBe('true');
	});

	it('renders extra controls in the control bar', () => {
		const { wrapper } = mountInRoom(
			() =>
				h(AudioConference, null, {
					controls: () => h('button', { class: 'extra-control' }, 'Raise hand'),
				}),
			new Room(),
		);

		expect(wrapper.find('.lk-control-bar .extra-control').exists()).toBe(true);
	});
});

describe.each([
	['VideoConference', VideoConference],
	['AudioConference', AudioConference],
])('%s participant notices', (_name, component) => {
	it('shows a notice when someone joins, and emits it', async () => {
		const room = new Room();
		const onParticipantNotice = vi.fn();
		const { wrapper } = inRoom(component, { onParticipantNotice }, room);

		room.emit(RoomEvent.ParticipantConnected, remote('ada', 'Ada'));
		await nextTick();

		expect(wrapper.get('.lk-participant-notice').text()).toBe('Ada joined');
		expect(onParticipantNotice).toHaveBeenCalledWith(
			expect.objectContaining({ kind: 'joined', name: 'Ada' }),
		);
	});

	it('hides the notices without participantNotices, and still emits them', async () => {
		const room = new Room();
		const onParticipantNotice = vi.fn();
		const { wrapper } = inRoom(component, { participantNotices: false, onParticipantNotice }, room);

		room.emit(RoomEvent.ParticipantConnected, remote('ada', 'Ada'));
		await nextTick();

		expect(wrapper.get('.lk-participant-notices').attributes('style')).toContain('display: none');
		expect(onParticipantNotice).toHaveBeenCalledTimes(1);
	});
});

describe.each([
	['VideoConference', VideoConference],
	['AudioConference', AudioConference],
])('%s room header', (_name, component) => {
	it('shows the room header with the participant count', () => {
		const { wrapper } = inRoom(component);

		expect(wrapper.get('.lk-room-header .lk-participant-count').text()).toContain('1');
		expect(wrapper.get('.lk-room-header-end .lk-call-duration').text()).toBe('00:00:00');
	});

	it('hides the duration without callDuration', () => {
		const { wrapper } = inRoom(component, { callDuration: false });

		expect(wrapper.find('.lk-room-header').exists()).toBe(true);
		expect(wrapper.find('.lk-call-duration').exists()).toBe(false);
	});

	it('hides the room header without roomHeader', () => {
		const { wrapper } = inRoom(component, { roomHeader: false });

		expect(wrapper.find('.lk-room-header').exists()).toBe(false);
	});

	it('renders the room-header slot at the end of the header', () => {
		const { wrapper } = mountInRoom(() =>
			h(component, null, { 'room-header': () => h('button', { class: 'invite' }, 'Invite') }),
		);

		expect(wrapper.find('.lk-room-header-end .invite').exists()).toBe(true);
	});
});
