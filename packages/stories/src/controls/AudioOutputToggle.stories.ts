import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { AudioOutputToggle } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/AudioOutputToggle',
	component: AudioOutputToggle,
	decorators: [withRoom],
	argTypes: {
		showIcon: { description: 'Shows the speaker icon.', control: 'boolean' },
		enabled: {
			description: 'Whether the toggle is on. Bind it with `v-model:enabled`.',
			control: 'boolean',
		},
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The label. Gets `enabled`.', control: false },
		...eventArgTypes({
			'update:enabled': 'Emitted when the toggle changes.',
			change: 'Emitted with the new state when the toggle changes.',
		}),
	},
	args: {
		showIcon: true,
		onChange: fn(),
	},
} satisfies Meta<typeof AudioOutputToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

function withLabel(label: string): Story['render'] {
	return (args) => ({
		setup() {
			return () => h(AudioOutputToggle, args, { default: () => label });
		},
	});
}

/** The room audio plays. */
export const Speaker: Story = {
	render: withLabel('Speaker'),
};

/** The room audio is muted. */
export const Muted: Story = {
	args: { enabled: false },
	render: withLabel('Speaker'),
};

/** Without a label, the button needs an `aria-label`. */
export const IconOnly: Story = {
	render: (args) => ({
		setup() {
			return () => h(AudioOutputToggle, { ...args, 'aria-label': 'Speaker' });
		},
	}),
};
