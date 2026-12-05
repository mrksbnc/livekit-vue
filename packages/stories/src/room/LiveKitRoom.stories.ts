import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { ConnectionStatus, LiveKitRoom } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/LiveKitRoom',
	component: LiveKitRoom,
	argTypes: {
		serverUrl: { description: 'The URL of the LiveKit server.', control: false },
		token: {
			description: 'The access token. Without it, the room stays disconnected.',
			control: false,
		},
		connect: {
			description: 'Connects the room. Set it to `false` to disconnect, or to connect later.',
			control: 'boolean',
		},
		audio: {
			description: 'Publishes the microphone after the connection starts.',
			control: false,
			table: { type: { summary: 'AudioCaptureOptions | boolean' } },
		},
		video: {
			description: 'Publishes the camera after the connection starts.',
			control: false,
			table: { type: { summary: 'VideoCaptureOptions | boolean' } },
		},
		screen: {
			description: 'Shares the screen after the connection starts.',
			control: false,
			table: { type: { summary: 'ScreenShareCaptureOptions | boolean' } },
		},
		audioOutput: {
			description:
				'`false` turns off the audio of the room. An object with `deviceId` selects the speaker.',
			control: false,
			table: { type: { summary: 'AudioOutputOptions | boolean' } },
		},
		videoQuality: {
			description:
				'The video quality to start with: `receive` limits the video of the others, and `send` is the resolution of the camera.',
			control: false,
			table: { type: { summary: 'VideoQualityChoices' } },
		},
		persistUserChoices: {
			description:
				'Saves whether the microphone and the camera are on, and uses it for the next connection.',
			control: 'boolean',
		},
		options: {
			description: 'The options of the room that the component creates.',
			control: false,
			table: { type: { summary: 'RoomOptions' } },
		},
		encryption: {
			description: 'Encrypts the room that the component creates end to end.',
			control: false,
			table: { type: { summary: 'RoomEncryptionOptions' } },
		},
		connectOptions: {
			description: 'The options of the connection.',
			control: false,
			table: { type: { summary: 'RoomConnectOptions' } },
		},
		room: {
			description:
				'The room to use. Without it, the component uses the room context, or creates a room.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		simulateParticipants: {
			description: 'Simulates this number of participants, and does not connect. For tests only.',
			control: false,
		},
		size: { description: 'The size of the components in the room.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The content. Gets `room`.', control: false },
		...eventArgTypes({
			connected: 'Emitted after the room connected.',
			disconnected: 'Emitted after the room disconnected, with the reason.',
			error: 'Emitted when the connection fails, or when a local track can not be published.',
			mediaDeviceFailure: 'Emitted when a camera or a microphone fails.',
			encryptionError:
				'Emitted when the end-to-end encryption can not start, or can not decrypt media.',
		}),
	},
	args: {
		connect: false,
		persistUserChoices: true,
		unstyled: false,
		onConnected: fn(),
		onDisconnected: fn(),
		onError: fn(),
		onMediaDeviceFailure: fn(),
		onEncryptionError: fn(),
	},
	render: (args) => ({
		setup() {
			return () => h(LiveKitRoom, args, { default: () => h(ConnectionStatus) });
		},
	}),
} satisfies Meta<typeof LiveKitRoom>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A room that is not connected. `ConnectionStatus` reads the room context. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector('.lk-room-container')).toHaveAttribute(
			'data-lk-connection-state',
			'disconnected',
		);
	},
};

/**
 * A token without `serverUrl`. The connection fails, and the component emits `error`.
 * `ConnectionStatus` shows the state of the room, which stays `disconnected`.
 */
export const MissingServerUrl: Story = {
	args: { connect: true, token: 'token' },
	play: async ({ args, canvasElement }) => {
		await expect(canvasElement.querySelector('.lk-room-container')).toHaveAttribute(
			'data-lk-connection-state',
			'failed',
		);
		await expect(args.onError).toHaveBeenCalledWith(
			expect.objectContaining({ message: 'no livekit url provided' }),
		);
	},
};
