import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { MediaDeviceMenu } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/MediaDeviceMenu',
	component: MediaDeviceMenu,
	decorators: [withRoom],
	argTypes: {
		kind: {
			description:
				'The kind of device to list. Without it, the menu lists the microphones and the cameras.',
			control: 'inline-radio',
			options: [undefined, 'audioinput', 'videoinput', 'audiooutput'],
		},
		initialSelection: { description: 'The ID of the device to select on mount.', control: 'text' },
		tracks: {
			description: 'The local tracks to switch, by kind. Without them, the menu switches the room.',
			control: false,
			table: {
				type: {
					summary:
						'Partial<Record<MediaDeviceKind, LocalAudioTrack | LocalVideoTrack | undefined>>',
				},
			},
		},
		requestPermissions: {
			description: 'Asks for the device permission when the menu opens.',
			control: 'boolean',
		},
		disabled: { description: 'Disables the button.', control: 'boolean' },
		open: {
			description: 'Whether the menu is open. Bind it with `v-model:open`.',
			control: 'boolean',
		},
		size: { description: 'The size of the button and the menu.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The label of the button. Gets `open`.', control: false },
		prepend: { description: 'Items above the devices. Gets `kind` and `close`.', control: false },
		append: { description: 'Items below the devices. Gets `kind` and `close`.', control: false },
		...eventArgTypes({
			'update:open': 'Emitted when the menu opens or closes.',
			activeDeviceChange:
				'Emitted with the `kind` and the `deviceId` when the active device changes.',
		}),
	},
	args: { requestPermissions: false, disabled: false, onActiveDeviceChange: fn() },
	render: (args) => ({
		setup() {
			return () => h(MediaDeviceMenu, args, { default: () => 'Devices' });
		},
	}),
} satisfies Meta<typeof MediaDeviceMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The microphones and the cameras. */
export const AllInputs: Story = {};

/** The microphones. */
export const Microphones: Story = {
	args: { kind: 'audioinput' },
};

/** A button that does not open the menu. */
export const Disabled: Story = {
	args: { disabled: true },
};

/** An item below the devices, through the `append` slot. */
export const WithExtraItems: Story = {
	args: { kind: 'videoinput' },
	render: (args) => ({
		components: { MediaDeviceMenu },
		setup: () => ({ args }),
		template: `
			<MediaDeviceMenu v-bind="args">
				Camera
				<template #append="{ close }">
					<div class="lk-device-menu-heading">Effects</div>
					<button type="button" class="lk-button" @click="close">Mirror my video</button>
				</template>
			</MediaDeviceMenu>
		`,
	}),
};

/** On a low screen, the menu stays inside the window and scrolls. */
export const LowScreen: Story = {
	args: { kind: 'videoinput' },
	globals: { viewport: { value: 'landscapePhone', isRotated: false } },
	parameters: {
		viewport: {
			options: {
				landscapePhone: {
					name: 'Landscape phone',
					type: 'mobile',
					styles: { width: '844px', height: '390px' },
				},
			},
		},
	},
	render: (args) => ({
		components: { MediaDeviceMenu },
		setup: () => ({ args }),
		template: `
			<MediaDeviceMenu v-bind="args">
				Camera
				<template #append="{ close }">
					<div class="lk-device-menu-heading">Effects</div>
					<div style="display: grid">
						<button v-for="i in 8" :key="i" type="button" class="lk-button" @click="close">
							Effect {{ i }}
						</button>
					</div>
				</template>
			</MediaDeviceMenu>
		`,
	}),
	play: async ({ canvas, canvasElement, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Camera' }));

		const [menu] = canvasElement.getElementsByClassName('lk-device-menu');

		if (menu === undefined) {
			throw new Error('The story has no menu.');
		}

		await waitFor(async () => {
			const { top, bottom } = menu.getBoundingClientRect();

			await expect(top).toBeGreaterThanOrEqual(0);
			await expect(bottom).toBeLessThanOrEqual(window.innerHeight);
			await expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight);
		});
	},
};
