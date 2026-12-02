import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Track } from 'livekit-client';
import { computed, h } from 'vue';

import { withRoom } from '#stories/support/decorators';
import { AudioVisualizer, useTracks } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/AudioVisualizer',
	component: AudioVisualizer,
	decorators: [withRoom],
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

export const LocalMicrophone: Story = {};
