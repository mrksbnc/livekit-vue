import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { MediaDeviceSelect } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/MediaDeviceSelect',
	component: MediaDeviceSelect,
	decorators: [withRoom],
	argTypes: {
		kind: {
			description: 'The kind of device to list.',
			control: 'inline-radio',
			options: ['audioinput', 'videoinput', 'audiooutput'],
		},
		initialSelection: {
			description:
				'The ID of the device to select on mount. The browser may use another device if it is missing.',
			control: 'text',
		},
		exactMatch: {
			description:
				'Requires the selected device. When `false`, the browser may use another device.',
			control: 'boolean',
		},
		track: {
			description: 'The local track to switch. Without it, the component switches the room.',
			control: false,
			table: { type: { summary: 'LocalAudioTrack | LocalVideoTrack' } },
		},
		requestPermissions: {
			description: 'Asks for the device permission, so the list shows the device labels.',
			control: 'boolean',
		},
		activeDeviceId: {
			description: 'The ID of the selected device. Bind it with `v-model:active-device-id`.',
			control: 'text',
		},
		size: { description: 'The size of the buttons.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'Replaces the button of each device. Gets `device`, `active` and `select`.',
			control: false,
		},
		...eventArgTypes({
			'update:activeDeviceId': 'Emitted with the ID of the device that the room or track uses.',
			deviceListChange: 'Emitted with the new list when a device is added or removed.',
			deviceSelectError: 'Emitted when the browser cannot switch to the device.',
			error: 'Emitted when the browser cannot list the devices.',
		}),
	},
	args: {
		kind: 'audioinput',
		requestPermissions: false,
		'onUpdate:activeDeviceId': fn(),
		onDeviceListChange: fn(),
		onDeviceSelectError: fn(),
		onError: fn(),
	},
} satisfies Meta<typeof MediaDeviceSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The microphones of the room. */
export const Microphones: Story = {};

/** The cameras of the room. */
export const Cameras: Story = {
	args: { kind: 'videoinput' },
};

/** The speakers. Only browsers that can select an audio output list them. */
export const Speakers: Story = {
	args: { kind: 'audiooutput' },
};
