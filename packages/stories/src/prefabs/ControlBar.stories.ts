import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn } from 'storybook/test';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withLayout, withRoom } from '#stories/support/decorators.ts';
import { ControlBar } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/ControlBar',
	component: ControlBar,
	decorators: [withLayout, withRoom],
	argTypes: {
		variation: {
			description: 'How the buttons look: with an icon, with an icon and a label, or with a label.',
			control: 'inline-radio',
			options: ['minimal', 'verbose', 'textOnly'],
		},
		controls: {
			description: 'The controls to show.',
			control: 'object',
			table: { type: { summary: 'ControlBarControls' } },
		},
		saveUserChoices: {
			description: 'Saves the devices and their state for the next visit.',
			control: 'boolean',
		},
		size: { description: 'The size of the buttons.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Extra controls at the end of the bar.', control: false },
		'microphone-menu': {
			description: 'Items at the end of the microphone menu. Gets `track` and `close`.',
			control: false,
		},
		'camera-menu': {
			description: 'Items at the end of the camera menu. Gets `track` and `close`.',
			control: false,
		},
		...eventArgTypes({
			deviceError: 'Emitted with the `source` and the `error` when a device fails.',
			raiseHandError:
				'Emitted with the error when the server does not accept a raised or lowered hand.',
		}),
	},
	args: {
		variation: 'minimal',
		saveUserChoices: false,
		onDeviceError: fn(),
		onRaiseHandError: fn(),
		controls: {
			microphone: true,
			camera: true,
			screenShare: true,
			raiseHand: false,
			chat: true,
			settings: false,
			leave: true,
		},
	},
} satisfies Meta<typeof ControlBar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Icons without labels. */
export const Minimal: Story = {};

/** Icons with labels. */
export const Verbose: Story = {
	args: { variation: 'verbose' },
};

/** The controls that do not fit go to the next row. */
export const NarrowVerbose: Story = {
	args: { variation: 'verbose' },
	decorators: [() => ({ template: '<div style="inline-size: min(20rem, 90vw)"><story /></div>' })],
	play: async ({ canvas, canvasElement }) => {
		await canvas.findByRole('button', { name: 'Leave' });

		const [bar] = canvasElement.getElementsByClassName('lk-control-bar');

		if (bar === undefined) {
			throw new Error('The story has no control bar.');
		}

		const area = bar.getBoundingClientRect();
		const buttons = [...bar.querySelectorAll('button')].map((button) =>
			button.getBoundingClientRect(),
		);

		await expect(Math.min(...buttons.map(({ left }) => left))).toBeGreaterThanOrEqual(area.left);
		await expect(Math.max(...buttons.map(({ right }) => right))).toBeLessThanOrEqual(area.right);
		await expect(Math.max(...buttons.map(({ bottom }) => bottom))).toBeLessThanOrEqual(area.bottom);
	},
};

/** With the button that raises the hand. */
export const RaiseHand: Story = {
	args: { controls: { raiseHand: true, chat: true } },
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Raise hand' }));
		await expect(await canvas.findByRole('button', { name: 'Lower hand' })).toBeVisible();
	},
};

/** Labels without icons. */
export const TextOnly: Story = {
	args: { variation: 'textOnly' },
};

/** Only the button that leaves the room. */
export const LeaveOnly: Story = {
	args: {
		controls: { microphone: false, camera: false, screenShare: false, chat: false, leave: true },
	},
};

/** Extra items in the microphone menu and the camera menu. */
export const WithMenuSlots: Story = {
	render: (args) => ({
		components: { ControlBar },
		setup: () => ({ args }),
		template: `
			<ControlBar v-bind="args">
				<template #microphone-menu="{ close }">
					<div class="lk-device-menu-heading">Audio</div>
					<button type="button" class="lk-button" @click="close">Noise filter</button>
				</template>
				<template #camera-menu="{ close }">
					<div class="lk-device-menu-heading">Effects</div>
					<button type="button" class="lk-button" @click="close">Blur my background</button>
				</template>
			</ControlBar>
		`,
	}),
};
