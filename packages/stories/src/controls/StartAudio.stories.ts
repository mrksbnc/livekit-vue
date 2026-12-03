import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Room } from 'livekit-client';
import { h } from 'vue';

import { StartAudio } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/StartAudio',
	component: StartAudio,
	argTypes: {
		label: { description: 'The label of the button.', control: 'text' },
		room: {
			description:
				'The room to start the audio of. Without it, the component reads the room context.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Replaces the label.', control: false },
	},
	args: { label: 'Allow audio' },
	render: (args) => ({
		setup() {
			const room = new Room();
			// The room reports blocked audio only after a browser refuses to play it, so the story sets it.
			Object.defineProperty(room, 'canPlaybackAudio', { value: false, configurable: true });

			return () => h(StartAudio, { ...args, room });
		},
	}),
} satisfies Meta<typeof StartAudio>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The browser blocks the audio of the room, so the button shows. */
export const Default: Story = {};
