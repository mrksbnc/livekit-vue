import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withParticipant } from '#stories/support/decorators';
import { ParticipantAvatar } from '@mrksbnc/livekit-vue';

const PORTRAIT = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f2c4a0"/><circle cx="32" cy="26" r="12" fill="#7a4b2a"/><path d="M12 64c2-14 10-20 20-20s18 6 20 20z" fill="#2f5d8a"/></svg>',
)}`;

const meta = {
	title: 'Participant/ParticipantAvatar',
	component: ParticipantAvatar,
	decorators: [withParticipant],
	argTypes: {
		participant: {
			description:
				'The participant to show. Without it, the component reads the participant context.',
			control: false,
			table: { type: { summary: 'Participant' } },
		},
		src: {
			description:
				'The URL of the image. It wins over the attributes and the metadata of the participant.',
			control: 'text',
		},
		name: {
			description: 'The name to take the initials from. It wins over the name of the participant.',
			control: 'text',
		},
		size: { description: 'The size of the avatar.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
	},
	render: (args) => ({
		setup() {
			return () =>
				h('div', { style: { width: '160px', height: '160px', containerType: 'size' } }, [
					h(ParticipantAvatar, args),
				]);
		},
	}),
} satisfies Meta<typeof ParticipantAvatar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Without an image, the avatar shows the initials. */
export const Initials: Story = {};

/** An image from `src`. */
export const Image: Story = {
	args: { src: PORTRAIT },
};

/** An image that fails to load falls back to the initials. */
export const BrokenImage: Story = {
	args: { src: 'data:image/png;base64,AAAA' },
};
