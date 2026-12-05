import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant } from 'livekit-client';
import { h, markRaw } from 'vue';

import { withParticipant } from '#stories/support/decorators.ts';
import { person, portrait } from '#stories/support/people.ts';
import { ParticipantAvatar } from '@mrksbnc/livekit-vue';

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
		allowUrl: {
			description:
				'Decides whether to load a picture from the attributes or the metadata of the participant. Gets the URL and the participant.',
			control: false,
			table: { type: { summary: '(url: string, participant?: Participant) => boolean' } },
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
	args: { src: portrait(0) },
};

/** An image from the metadata of the participant. */
export const ImageFromMetadata: Story = {
	args: {
		// Storybook makes the args reactive, and a participant of the LiveKit client must stay raw.
		participant: markRaw(
			new Participant('PA_grace', 'grace', 'Grace Hopper', JSON.stringify({ avatar: portrait(1) })),
		),
	},
};

/** Each name has its own color. */
export const Colors: Story = {
	render: () => ({
		setup() {
			return () =>
				h(
					'div',
					{
						style: {
							display: 'grid',
							gridTemplateColumns: 'repeat(auto-fit, 4rem)',
							gap: '1rem',
							width: 'min(29rem, 90vw)',
						},
					},
					Array.from({ length: 18 }, (_, i) =>
						h(ParticipantAvatar, { key: i, name: person(i).name }),
					),
				);
		},
	}),
};

/** An image that fails to load falls back to the initials. */
export const BrokenImage: Story = {
	args: { src: 'data:image/png;base64,AAAA' },
};
