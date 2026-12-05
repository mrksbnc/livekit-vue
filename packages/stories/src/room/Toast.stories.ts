import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withToastStage } from '#stories/support/decorators.ts';
import { Toast, useProvideToastContext, useToast } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/Toast',
	component: Toast,
	argTypes: {
		size: { description: 'The size of the toast.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The content.', control: false },
	},
	args: { unstyled: false },
	decorators: [withToastStage],
	render: (args) => ({
		setup() {
			return () => h(Toast, args, { default: () => 'The recording started.' });
		},
	}),
} satisfies Meta<typeof Toast>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A short message at the top of the page. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(canvas.getByRole('status')).toHaveTextContent('The recording started.');
	},
};

/** The button adds a message, which stays for 5 seconds. */
export const Messages: Story = {
	render: (args) => ({
		setup() {
			useProvideToastContext();

			const { messages, addToast } = useToast();

			function add(): void {
				addToast('You joined the call.', 'success');
			}

			return () => [
				h('button', { type: 'button', class: 'lk-button', onClick: add }, 'Show a message'),
				messages.value.map((message) =>
					h(Toast, { ...args, key: message.id }, () => message.message),
				),
			];
		},
	}),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show a message' }));
		await expect(await canvas.findByRole('status')).toHaveTextContent('You joined the call.');
	},
};
