import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, waitFor } from 'storybook/test';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import { useRemoteMicrophone } from '#stories/support/tracks.ts';
import { AudioOutputToggle, RoomAudioRenderer } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/RoomAudioRenderer',
	component: RoomAudioRenderer,
	decorators: [withRoom],
	argTypes: {
		room: {
			description:
				'The room to play. Without it, the component reads the room context. Read on mount.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		volume: {
			description: 'The volume of all tracks, from `0` to `1`.',
			control: { type: 'range', min: 0, max: 1, step: 0.1 },
		},
		muted: {
			description: 'Stops all tracks. The server then sends no audio for them.',
			control: 'boolean',
		},
	},
	// The component has no visible output, so the story shows the button that turns it off.
	render: (args) => ({
		setup() {
			useRemoteMicrophone();

			return () => [
				h(RoomAudioRenderer, args),
				h(AudioOutputToggle, null, { default: () => 'Speaker' }),
			];
		},
	}),
} satisfies Meta<typeof RoomAudioRenderer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The button turns the audio of the room off and on. The tracks have no sound. */
export const Default: Story = {
	play: async ({ canvas, canvasElement, userEvent }) => {
		const toggle = canvas.getByRole('button', { name: 'Speaker' });

		await waitFor(async () => {
			await expect(canvasElement.querySelector('audio')).toHaveProperty('volume', 1);
		});
		await userEvent.click(toggle);
		await waitFor(async () => {
			await expect(canvasElement.querySelector('audio')).toHaveProperty('volume', 0);
		});
		await userEvent.click(toggle);
		await waitFor(async () => {
			await expect(canvasElement.querySelector('audio')).toHaveProperty('volume', 1);
		});
	},
};
