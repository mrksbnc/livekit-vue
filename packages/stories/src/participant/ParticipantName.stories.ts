import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { withParticipant } from '#stories/support/decorators';
import { ParticipantName } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/ParticipantName',
	component: ParticipantName,
	decorators: [withParticipant],
} satisfies Meta<typeof ParticipantName>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
