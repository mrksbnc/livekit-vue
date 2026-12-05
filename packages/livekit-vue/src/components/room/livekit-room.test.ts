import { mount } from '@vue/test-utils';
import { DisconnectReason, MediaDeviceFailure, Room } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, ref, shallowRef } from 'vue';

import LiveKitRoom from '#/components/room/LiveKitRoom.vue';
import { useLiveKitRoom } from '#/composables/useLiveKitRoom.ts';
import { useRoomContext } from '#/context/room.context.ts';

vi.mock('#/composables/useLiveKitRoom.ts', () => ({ useLiveKitRoom: vi.fn() }));

type LiveKitRoomProps = Parameters<typeof useLiveKitRoom>[0];

function forwardedProps(): LiveKitRoomProps {
	const props = vi.mocked(useLiveKitRoom).mock.calls[0]?.[0];

	if (props === undefined) {
		throw new Error('useLiveKitRoom was not called');
	}

	return props;
}

describe('LiveKitRoom', () => {
	const room = new Room();
	const roomRef = shallowRef<Room | undefined>(room);

	beforeEach(() => {
		roomRef.value = room;
		vi.mocked(useLiveKitRoom).mockReturnValue({
			room: roomRef,
			connectionState: ref('connected'),
		} as never);
	});

	it('forwards its props to useLiveKitRoom', () => {
		const options = { adaptiveStream: true };
		const connectOptions = { autoSubscribe: false };
		const encryption = { key: 'passphrase', worker: vi.fn<() => Worker>() };

		mount(LiveKitRoom, {
			props: {
				serverUrl: 'wss://example.test',
				token: 'token',
				audio: true,
				video: true,
				screen: true,
				persistUserChoices: false,
				connect: false,
				options,
				connectOptions,
				encryption,
				room,
				simulateParticipants: 3,
			},
		});

		const props = forwardedProps();

		expect({
			serverUrl: props.serverUrl,
			token: props.token,
			audio: props.audio,
			video: props.video,
			screen: props.screen,
			persistUserChoices: props.persistUserChoices,
			connect: props.connect,
			options: props.options,
			connectOptions: props.connectOptions,
			encryption: props.encryption,
			room: props.room,
			simulateParticipants: props.simulateParticipants,
		}).toEqual({
			serverUrl: 'wss://example.test',
			token: 'token',
			audio: true,
			video: true,
			screen: true,
			persistUserChoices: false,
			connect: false,
			options,
			connectOptions,
			encryption,
			room,
			simulateParticipants: 3,
		});
	});

	it('emits the events of the room', () => {
		const wrapper = mount(LiveKitRoom);
		const props = forwardedProps();
		const error = new Error('failed');

		props.onConnected?.();
		props.onDisconnected?.(DisconnectReason.CLIENT_INITIATED);
		props.onError?.(error);
		props.onMediaDeviceFailure?.(MediaDeviceFailure.NotFound);
		props.onEncryptionError?.(error);

		expect(wrapper.emitted('connected')).toEqual([[]]);
		expect(wrapper.emitted('disconnected')).toEqual([[DisconnectReason.CLIENT_INITIATED]]);
		expect(wrapper.emitted('error')).toEqual([[error]]);
		expect(wrapper.emitted('mediaDeviceFailure')).toEqual([[MediaDeviceFailure.NotFound]]);
		expect(wrapper.emitted('encryptionError')).toEqual([[error]]);
	});

	it('provides the room to its slot, with the connection state', () => {
		let provided: Room | undefined;

		const wrapper = mount(LiveKitRoom, {
			slots: {
				default: () =>
					h({
						setup() {
							provided = useRoomContext().value;

							return () => h('span', 'child');
						},
					}),
			},
		});

		const root = wrapper.get('div');

		expect(root.classes()).toEqual(['lk-root', 'lk-room-container']);
		expect(root.attributes('data-lk-connection-state')).toBe('connected');
		expect(provided).toBe(room);
	});

	it('renders no slot while it has no room', () => {
		roomRef.value = undefined;

		const wrapper = mount(LiveKitRoom, { slots: { default: () => h('span', 'child') } });

		expect(wrapper.find('span').exists()).toBe(false);
	});
});
