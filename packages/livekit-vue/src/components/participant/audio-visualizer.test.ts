import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { mount } from '@vue/test-utils';
import { Participant, Track } from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref, shallowRef, toValue } from 'vue';

import AudioVisualizer from '#/components/participant/AudioVisualizer.vue';
import { useMultibandTrackVolume } from '#/composables/useTrackVolume.ts';
import { useMaybeTrackRefContext } from '#/context/track-reference.context.ts';

vi.mock('#/composables/useTrackVolume.ts', () => ({ useMultibandTrackVolume: vi.fn() }));
vi.mock('#/context/track-reference.context.ts', () => ({ useMaybeTrackRefContext: vi.fn() }));

describe('AudioVisualizer', () => {
	const participant = new Participant('PA_ada', 'ada', 'Ada');
	const trackRef: TrackReferenceOrPlaceholder = {
		participant,
		source: Track.Source.Microphone,
	};
	const frequencyBands = ref<number[]>([0, 0.5, 1, 0, 0, 0, 0]);

	beforeEach(() => {
		frequencyBands.value = [0, 0.5, 1, 0, 0, 0, 0];
		vi.mocked(useMaybeTrackRefContext).mockReturnValue(undefined);
		vi.mocked(useMultibandTrackVolume).mockReturnValue({ frequencyBands });
	});

	it('draws one bar per band, as tall as its volume', () => {
		const wrapper = mount(AudioVisualizer, { props: { trackRef } });
		const bars = wrapper.findAll('g rect');

		expect(wrapper.get('svg').classes()).toContain('lk-audio-visualizer');
		expect(bars).toHaveLength(7);
		expect(bars.map((bar) => bar.attributes('height'))).toEqual([
			'0',
			'25',
			'50',
			'0',
			'0',
			'0',
			'0',
		]);
		expect(bars[2]?.attributes('y')).toBe('20');
	});

	it('measures seven bands of the track it receives', () => {
		mount(AudioVisualizer, { props: { trackRef } });

		const props = vi.mocked(useMultibandTrackVolume).mock.calls[0]?.[0];

		expect(props?.options).toEqual({ bands: 7, loPass: 300 });
		expect(toValue(props?.trackOrTrackReference)).toBe(trackRef);
	});

	it('measures the track of the context without a prop', () => {
		vi.mocked(useMaybeTrackRefContext).mockReturnValue(shallowRef(trackRef));

		mount(AudioVisualizer);

		const props = vi.mocked(useMultibandTrackVolume).mock.calls[0]?.[0];

		expect(toValue(props?.trackOrTrackReference)).toBe(trackRef);
	});
});
