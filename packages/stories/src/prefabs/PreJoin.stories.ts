import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { ref } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { PreJoin } from '@mrksbnc/livekit-vue';
import { BackgroundEffectSelect, type BackgroundEffect } from '@mrksbnc/livekit-vue/background';

import dawn from '../../../../apps/playground/assets/backgrounds/dawn.jpg';
import lagoon from '../../../../apps/playground/assets/backgrounds/lagoon.jpg';
import studio from '../../../../apps/playground/assets/backgrounds/studio.jpg';

const IMAGES = [
	{ url: dawn, label: 'Dawn' },
	{ url: lagoon, label: 'Lagoon' },
	{ url: studio, label: 'Studio' },
];

const meta = {
	title: 'Prefabs/PreJoin',
	component: PreJoin,
	argTypes: {
		defaults: {
			description: 'The choices to start with.',
			control: 'object',
			table: { type: { summary: 'Partial<PreJoinChoices>' } },
		},
		validate: {
			description:
				'Returns whether the choices are valid. Without it, a username that is not empty is valid.',
			control: false,
			table: { type: { summary: '(values: PreJoinChoices) => boolean' } },
		},
		debug: { description: 'Shows the choices as text below the form.', control: 'boolean' },
		joinLabel: { description: 'The label of the join button.', control: 'text' },
		micLabel: {
			description: 'The label of the microphone button, until the name of the device is known.',
			control: 'text',
		},
		camLabel: {
			description: 'The label of the camera button, until the name of the device is known.',
			control: 'text',
		},
		speakerLabel: {
			description: 'The label of the speaker button, until the name of the device is known.',
			control: 'text',
		},
		userLabel: { description: 'The label of the username field.', control: 'text' },
		settingsLabel: { description: 'The label of the settings button.', control: 'text' },
		settingsButton: {
			description: 'Shows the settings button on the preview, for the video quality.',
			control: 'boolean',
		},
		participantCount: {
			description:
				'How many participants are in the room now, from your server. Without it, the form says nothing about them.',
			control: { type: 'number', min: 0 },
		},
		persistUserChoices: {
			description: 'Saves the choices for the next visit.',
			control: 'boolean',
		},
		videoProcessor: {
			description: 'The processor for the camera preview.',
			control: false,
			table: { type: { summary: 'TrackProcessor<Track.Kind.Video>' } },
		},
		size: { description: 'The size of the form.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		placeholder: {
			description: 'Replaces the avatar that shows while the camera is off.',
			control: false,
		},
		'microphone-menu': {
			description: 'Items at the end of the microphone menu. Gets `track` and `close`.',
			control: false,
		},
		'camera-menu': {
			description: 'Items at the end of the camera menu. Gets `track` and `close`.',
			control: false,
		},
		...eventArgTypes({
			submit: 'Emitted with the choices when you join.',
			error: 'Emitted when a device cannot start.',
		}),
	},
	args: {
		persistUserChoices: false,
		defaults: { username: '', audioEnabled: false, videoEnabled: false },
		joinLabel: 'Join room',
		micLabel: 'Microphone',
		camLabel: 'Camera',
		speakerLabel: 'Speaker',
		userLabel: 'Username',
		settingsLabel: 'Settings',
		settingsButton: true,
		onSubmit: fn(),
		onError: fn(),
	},
} satisfies Meta<typeof PreJoin>;

export default meta;

type Story = StoryObj<typeof meta>;

/** An empty form. */
export const Default: Story = {};

/** A form with a username, so the join button is enabled. */
export const WithUsername: Story = {
	args: {
		defaults: { username: 'Ada', audioEnabled: false, videoEnabled: false },
	},
};

/** The form says how many participants are in the room, above the name. */
export const WithParticipantCount: Story = {
	args: {
		...WithUsername.args,
		participantCount: 3,
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByText('3 people are in the room')).toBeVisible();
	},
};

/** In a wide place, the name and the join button are next to the preview. */
export const TwoColumns: Story = {
	...WithParticipantCount,
	play: async ({ canvas }) => {
		const join = await canvas.findByRole('button', { name: 'Join room' });
		const microphone = canvas.getByRole('button', { name: 'Microphone' });
		const username = canvas.getByRole('textbox', { name: 'Username' });

		await expect(username.getBoundingClientRect().left).toBeGreaterThan(
			microphone.getBoundingClientRect().right,
		);
		// The join button is as wide as its label needs, and not as wide as the column.
		await expect(join.getBoundingClientRect().width).toBeLessThan(
			username.getBoundingClientRect().width,
		);
	},
};

/** A device that is off is red, as in the control bar. */
export const DevicesOff: Story = {
	...WithUsername,
	play: async ({ canvas }) => {
		const microphone = await canvas.findByRole('button', { name: 'Microphone' });
		const speaker = canvas.getByRole('button', { name: 'Speaker' });

		await expect(microphone).toHaveAttribute('data-lk-enabled', 'false');
		await expect(getComputedStyle(microphone).color).not.toBe(getComputedStyle(speaker).color);
	},
};

/** The settings button on the preview opens the video quality for the call. */
export const Settings: Story = {
	...WithUsername,
	play: async ({ args, canvas, userEvent }) => {
		const toggle = await canvas.findByRole('button', { name: 'Settings' });

		await userEvent.click(toggle);

		const receive = await canvas.findByRole('list', { name: 'Video you receive' });
		const send = canvas.getByRole('list', { name: 'Video you send' });

		await userEvent.click(within(receive).getByRole('button', { name: /^Low/u }));
		await userEvent.click(within(send).getByRole('button', { name: /^720p/u }));

		// The whole menu is in the window, and it ends where its button ends, over the preview.
		const menu = receive.closest('.lk-device-menu')?.getBoundingClientRect();

		await expect(menu?.top).toBeGreaterThanOrEqual(0);
		await expect(menu?.right).toBeLessThanOrEqual(window.innerWidth);
		await expect(Math.round(menu?.right ?? 0)).toBe(
			Math.round(toggle.getBoundingClientRect().right),
		);

		// Escape closes the menu, and the focus returns to the button.
		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(receive).not.toBeVisible());
		await expect(toggle).toHaveFocus();

		await userEvent.click(canvas.getByRole('button', { name: 'Join room' }));
		await expect(args.onSubmit).toHaveBeenCalledWith(
			expect.objectContaining({ receiveQuality: 'low', sendResolution: '720p' }),
		);
		await userEvent.click(toggle);
	},
};

/** A long device name ends in an ellipsis. It does not widen the form. */
export const LongDeviceName: Story = {
	args: {
		micLabel: 'Microphone array of the external display, channel 1 and channel 2',
		camLabel: 'Front camera of the external display in high definition',
	},
	decorators: [
		() => ({
			template:
				'<div style="display: flex; inline-size: min(24rem, 90vw)"><div><story /></div></div>',
		}),
	],
	play: async ({ canvas, canvasElement }) => {
		await canvas.findByRole('button', { name: /^Microphone array/u });

		const [form] = canvasElement.getElementsByClassName('lk-prejoin');

		await expect(form?.getBoundingClientRect().width).toBeLessThanOrEqual(384);
		await expect(form?.scrollWidth).toBe(form?.clientWidth);
	},
};

/** On a low screen, the two columns start earlier, and the join button is in view. */
export const LandscapePhone: Story = {
	...WithUsername,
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
	play: async ({ canvas }) => {
		const join = await canvas.findByRole('button', { name: 'Join room' });
		const username = canvas.getByRole('textbox', { name: 'Username' });

		await expect(join.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
		await expect(username.getBoundingClientRect().left).toBeGreaterThan(window.innerWidth / 2 - 1);
	},
};

/** Background effects for the preview, in the camera menu. */
export const WithBackgroundEffects: Story = {
	args: {
		defaults: { username: 'Ada', audioEnabled: false, videoEnabled: true },
	},
	render: (args) => ({
		components: { PreJoin, BackgroundEffectSelect },
		setup() {
			const effect = ref<BackgroundEffect>({ mode: 'blur' });

			return { args, effect, images: IMAGES };
		},
		template: `
			<PreJoin v-bind="args">
				<template #camera-menu="{ track }">
					<BackgroundEffectSelect v-model:effect="effect" :track="track" :images="images" />
				</template>
			</PreJoin>
		`,
	}),
};
