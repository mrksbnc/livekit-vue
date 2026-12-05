import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import {
	ChatToggle,
	createLayoutContext,
	LayoutContextProvider,
	SettingsMenuToggle,
	type LayoutContext,
} from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Layout/LayoutContextProvider',
	component: LayoutContextProvider,
	argTypes: {
		value: {
			description: 'The layout context to provide. Without it, the component creates one.',
			control: false,
			table: { type: { summary: 'LayoutContext' } },
		},
		default: { description: 'The content. Gets `layout`.', control: false },
		...eventArgTypes({
			pinChange: 'Emitted with the pinned tracks after a pin changes.',
			widgetChange: 'Emitted with the state of the chat and the settings after it changes.',
		}),
	},
	args: { onPinChange: fn(), onWidgetChange: fn() },
	render: (args) => () =>
		h(LayoutContextProvider, args, {
			default: ({ layout }: { layout: LayoutContext }) =>
				h('div', { style: { display: 'grid', gap: '0.75rem', justifyItems: 'center' } }, [
					h('div', { style: { display: 'flex', gap: '0.5rem' } }, [
						h(ChatToggle, null, { default: () => 'Chat' }),
						h(SettingsMenuToggle, null, { default: () => 'Settings' }),
					]),
					h(
						'output',
						`showChat: ${layout.widget.state.value.showChat}, showSettings: ${layout.widget.state.value.showSettings}`,
					),
				]),
		}),
} satisfies Meta<typeof LayoutContextProvider>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The buttons change the state, and the text reads it. */
export const Default: Story = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Chat' }));
		await expect(await canvas.findByText(/showChat: true/u)).toBeVisible();
		await expect(args.onWidgetChange).toHaveBeenCalledWith(
			expect.objectContaining({ showChat: true }),
		);
	},
};

/** The parent creates the context, so a button outside the provider can change it. */
export const GivenContext: Story = {
	render: (args) => ({
		setup() {
			const layout = createLayoutContext();

			function toggleChat(): void {
				layout.widget.dispatch({ msg: 'toggle_chat' });
			}

			return () =>
				h('div', { style: { display: 'flex', gap: '0.5rem' } }, [
					h('button', { type: 'button', class: 'lk-button', onClick: toggleChat }, 'Outside'),
					h(
						LayoutContextProvider,
						{ ...args, value: layout },
						{ default: () => h(ChatToggle, null, { default: () => 'Chat' }) },
					),
				]);
		},
	}),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Outside' }));
		await expect(canvas.getByRole('button', { name: 'Chat' })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
	},
};
