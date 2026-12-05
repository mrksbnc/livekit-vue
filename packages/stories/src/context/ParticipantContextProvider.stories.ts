import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant } from 'livekit-client';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { MOCK_PARTICIPANT } from '#stories/support/decorators.ts';
import {
	ParticipantAvatar,
	ParticipantContextProvider,
	ParticipantName,
} from '@mrksbnc/livekit-vue';

const meta: Meta = {
	title: 'Context/ParticipantContextProvider',
	component: ParticipantContextProvider,
	argTypes: {
		participant: {
			description: 'The participant to provide.',
			control: false,
			table: { type: { summary: 'Participant' } },
		},
		default: { description: 'The content.', control: false },
	},
	render: () => ({
		setup() {
			const participant = new Participant(
				MOCK_PARTICIPANT.sid,
				MOCK_PARTICIPANT.identity,
				MOCK_PARTICIPANT.name,
				MOCK_PARTICIPANT.metadata,
			);

			return () =>
				h('div', { style: { display: 'grid', gap: '0.5rem', justifyItems: 'center' } }, [
					h(ParticipantContextProvider, { participant }, () => [
						h(ParticipantAvatar),
						h(ParticipantName),
					]),
				]);
		},
	}),
};

export default meta;

type Story = StoryObj;

/** `ParticipantAvatar` and `ParticipantName` read the participant from the context. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(canvas.getByText(MOCK_PARTICIPANT.name)).toBeVisible();
	},
};
