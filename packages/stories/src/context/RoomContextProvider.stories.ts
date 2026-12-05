import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { useSimulatedRoom } from '#stories/support/decorators.ts';
import { ConnectionStatus, ParticipantCount, RoomContextProvider } from '@mrksbnc/livekit-vue';

const meta: Meta = {
	title: 'Context/RoomContextProvider',
	component: RoomContextProvider,
	argTypes: {
		room: {
			description: 'The room to provide.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		default: { description: 'The content.', control: false },
	},
	render: () => ({
		setup() {
			const room = useSimulatedRoom(4);

			return () =>
				h('div', { style: { display: 'flex', gap: '1rem', alignItems: 'center' } }, [
					h(RoomContextProvider, { room }, () => [h(ConnectionStatus), h(ParticipantCount)]),
				]);
		},
	}),
};

export default meta;

type Story = StoryObj;

/** `ConnectionStatus` and `ParticipantCount` read the room from the context. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByTitle('4 participants')).toBeVisible();
	},
};
