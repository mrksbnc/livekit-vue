import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withParticipant } from '#stories/support/decorators.ts';
import { ParticipantName } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/ParticipantName',
	component: ParticipantName,
	decorators: [withParticipant],
	argTypes: {
		participant: {
			description:
				'The participant to show. Without it, the component reads the participant context.',
			control: false,
			table: { type: { summary: 'Participant' } },
		},
		size: { description: 'The size of the text.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Content after the name.', control: false },
	},
} satisfies Meta<typeof ParticipantName>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The name of the participant. */
export const Default: Story = {};

/** A suffix after the name, through the default slot. */
export const WithSuffix: Story = {
	render: (args) => ({
		setup() {
			return () => h(ParticipantName, args, { default: () => ' (host)' });
		},
	}),
};
