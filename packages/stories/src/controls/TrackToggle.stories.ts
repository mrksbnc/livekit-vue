import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Track } from 'livekit-client';
import { fn } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { TrackToggle } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/TrackToggle',
	component: TrackToggle,
	decorators: [withRoom],
	argTypes: {
		source: {
			description: 'The track to toggle. Read on mount.',
			control: 'inline-radio',
			options: [Track.Source.Microphone, Track.Source.Camera, Track.Source.ScreenShare],
		},
		showIcon: { description: 'Shows the icon of the source.', control: 'boolean' },
		initialState: { description: 'Turns the track on or off on mount.', control: 'boolean' },
		captureOptions: {
			description: 'The options to capture the track with.',
			control: 'object',
			table: { type: { summary: 'CaptureOptionsBySource' } },
		},
		publishOptions: {
			description: 'The options to publish the track with.',
			control: 'object',
			table: { type: { summary: 'TrackPublishOptions' } },
		},
		enabled: {
			description: 'Whether the track is on. Bind it with `v-model:enabled`.',
			control: 'boolean',
		},
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The label. Gets `enabled` and `pending`.', control: false },
		...eventArgTypes({
			'update:enabled': 'Emitted when the track turns on or off.',
			change: 'Emitted with `enabled` and `isUserInitiated` when the track turns on or off.',
			deviceError: 'Emitted when the browser cannot start the device.',
		}),
	},
	args: {
		source: Track.Source.Microphone,
		showIcon: true,
		onChange: fn(),
		onDeviceError: fn(),
	},
} satisfies Meta<typeof TrackToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

function withLabel(label: string): Story['render'] {
	return (args) => ({
		setup() {
			return () => h(TrackToggle, args, { default: () => label });
		},
	});
}

/** The microphone of the local participant. */
export const Microphone: Story = {
	render: withLabel('Microphone'),
};

/** The camera of the local participant. */
export const Camera: Story = {
	args: { source: Track.Source.Camera },
	render: withLabel('Camera'),
};

/** The screen share of the local participant. */
export const ScreenShare: Story = {
	args: { source: Track.Source.ScreenShare },
	render: withLabel('Share screen'),
};

/** A label without the icon. */
export const WithoutIcon: Story = {
	args: { showIcon: false },
	render: withLabel('Microphone'),
};
