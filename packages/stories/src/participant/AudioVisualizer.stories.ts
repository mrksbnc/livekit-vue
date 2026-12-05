import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Track } from 'livekit-client';
import { computed, h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import { AudioVisualizer, useTracks } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/AudioVisualizer',
	component: AudioVisualizer,
	decorators: [
		// The visualizer takes the width of its parent.
		(story) => () => h('div', { style: { width: 'min(20rem, 90vw)' } }, [h(story())]),
		withRoom,
	],
	argTypes: {
		trackRef: {
			description:
				'The audio track to show. Without it, the component reads the track reference context.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder' } },
		},
		size: { description: 'The size of the visualizer.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
	},
	render: (args) => ({
		setup() {
			const { trackReferences } = useTracks([Track.Source.Microphone], {
				onlySubscribed: false,
			});
			const trackRef = computed(() => {
				return trackReferences.value[0];
			});

			return () => h(AudioVisualizer, { ...args, trackRef: trackRef.value });
		},
	}),
} satisfies Meta<typeof AudioVisualizer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The microphone of the local participant. The simulated microphone is silent. */
export const LocalMicrophone: Story = {};
