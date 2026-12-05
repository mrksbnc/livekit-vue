import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withLayout } from '#stories/support/decorators.ts';
import { ChatToggle, useLayoutContext } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/ChatToggle',
	component: ChatToggle,
	decorators: [withLayout],
	argTypes: {
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The label. Gets `isVisible` and `unreadCount`.', control: false },
	},
	args: { unstyled: false },
} satisfies Meta<typeof ChatToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

function renderUnread(count: number): Story['render'] {
	return (args) => ({
		setup() {
			const layout = useLayoutContext();

			layout.value.widget.dispatch({ msg: 'unread_msg', count });

			return () => h(ChatToggle, args, { default: () => 'Chat' });
		},
	});
}

/** The chat is hidden, and no message is unread. */
export const Default: Story = {
	render: renderUnread(0),
};

/** The badge shows the number of unread messages. */
export const Unread: Story = {
	render: renderUnread(3),
};

/** Above nine unread messages, the badge shows `9+`. */
export const ManyUnread: Story = {
	render: renderUnread(12),
	play: async ({ canvas }) => {
		await expect(canvas.getByRole('button')).toHaveAttribute('data-lk-unread-msgs', '9+');
	},
};

/** A click shows the chat, and the button is pressed. */
export const Pressed: Story = {
	render: renderUnread(0),
	play: async ({ canvas, userEvent }) => {
		const toggle = canvas.getByRole('button');

		await userEvent.click(toggle);
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
	},
};
