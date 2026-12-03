import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Room } from 'livekit-client';
import { h } from 'vue';

import { StartMediaButton } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/StartMediaButton',
	component: StartMediaButton,
	argTypes: {
		label: {
			description:
				'The label of the button. Without it, the label is `Start Audio` or `Start Video`.',
			control: 'text',
		},
		room: {
			description:
				'The room to start the media of. Without it, the component reads the room context. Read on mount.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'Replaces the label. Gets `canPlayAudio` and `canPlayVideo`.',
			control: false,
		},
	},
	args: { unstyled: false },
} satisfies Meta<typeof StartMediaButton>;

export default meta;

type Story = StoryObj<typeof meta>;

// The room reports blocked media only after a browser refuses to play it, so the story sets it.
function renderBlocked(media: 'canPlaybackAudio' | 'canPlaybackVideo'): Story['render'] {
	return (args) => ({
		setup() {
			const room = new Room();

			Object.defineProperty(room, media, { value: false, configurable: true });

			return () => h(StartMediaButton, { ...args, room });
		},
	});
}

/** The browser blocks the audio of the room. */
export const Audio: Story = {
	render: renderBlocked('canPlaybackAudio'),
};

/** The browser blocks the video of the room. */
export const Video: Story = {
	render: renderBlocked('canPlaybackVideo'),
};

/** The `label` prop replaces the label. */
export const CustomLabel: Story = {
	args: { label: 'Allow media' },
	render: renderBlocked('canPlaybackAudio'),
};
