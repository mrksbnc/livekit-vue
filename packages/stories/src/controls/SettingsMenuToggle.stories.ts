import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withLayout } from '#stories/support/decorators.ts';
import { GearIcon, SettingsMenuToggle } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/SettingsMenuToggle',
	component: SettingsMenuToggle,
	decorators: [withLayout],
	argTypes: {
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The label. Gets `isVisible`.', control: false },
	},
	args: { unstyled: false },
	render: (args) => () => h(SettingsMenuToggle, args, { default: () => [h(GearIcon), 'Settings'] }),
} satisfies Meta<typeof SettingsMenuToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The settings are hidden. */
export const Default: Story = {};

/** A click shows the settings, and the button is pressed. */
export const Pressed: Story = {
	play: async ({ canvas, userEvent }) => {
		const toggle = canvas.getByRole('button', { name: 'Settings' });

		await userEvent.click(toggle);
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
	},
};
