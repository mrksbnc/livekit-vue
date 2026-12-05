import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';
import { h, watch } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withLayout, withRoom } from '#stories/support/decorators.ts';
import { useFirstCameraTrack } from '#stories/support/tracks.ts';
import { ClearPinButton, useLayoutContext } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/ClearPinButton',
	component: ClearPinButton,
	decorators: [withLayout, withRoom],
	argTypes: {
		disabled: {
			description: 'Disables the button, also while a track is pinned.',
			control: 'boolean',
		},
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The label.', control: false },
		...eventArgTypes({
			click: 'Emitted after the button clears the pin.',
		}),
	},
	args: { disabled: false, onClick: fn() },
	render: (args) => ({
		setup() {
			const layout = useLayoutContext();
			const trackRef = useFirstCameraTrack();

			watch(
				trackRef,
				(trackReference) => {
					if (trackReference !== undefined) {
						layout.value.pin.dispatch({ msg: 'set_pin', trackReference });
					}
				},
				{ immediate: true },
			);

			return () => h(ClearPinButton, args, { default: () => 'Back to grid' });
		},
	}),
} satisfies Meta<typeof ClearPinButton>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A track is pinned, so the button is enabled. */
export const Default: Story = {};

/** The `disabled` prop wins over a pinned track. */
export const Disabled: Story = {
	args: { disabled: true },
};
