import * as componentsCore from '@livekit/components-core';
import type { TrackReference } from '@livekit/components-core';
import { mount } from '@vue/test-utils';
import {
	Participant,
	LocalTrackPublication,
	RemoteAudioTrack,
	RemoteTrackPublication,
	Room,
	Track,
	type TrackPublication,
} from 'livekit-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref, shallowRef } from 'vue';

import RoomContextProvider from '#/components/context/RoomContextProvider.vue';
import AudioTrack from '#/components/participant/AudioTrack.vue';
import VideoTrack from '#/components/participant/VideoTrack.vue';
import { getAudioOutputState } from '#/composables/useAudioOutput.ts';
import { useMediaTrackBySourceOrName } from '#/composables/useMediaTrackBySourceOrName.ts';
import { useMaybeTrackRefContext } from '#/context/track-reference.context.ts';

vi.mock('#/composables/useMediaTrackBySourceOrName.ts', () => ({
	useMediaTrackBySourceOrName: vi.fn(),
}));
vi.mock('#/context/track-reference.context.ts', () => ({ useMaybeTrackRefContext: vi.fn() }));

function remotePublication(): RemoteTrackPublication {
	const publication: unknown = Object.assign(Object.create(RemoteTrackPublication.prototype), {
		setEnabled: vi.fn(),
		setSubscribed: vi.fn(),
	});

	return publication as RemoteTrackPublication;
}

function remoteAudioTrack(): RemoteAudioTrack {
	const track: unknown = Object.assign(Object.create(RemoteAudioTrack.prototype), {
		setVolume: vi.fn(),
	});

	return track as RemoteAudioTrack;
}

function localPublication(): LocalTrackPublication {
	const publication: unknown = Object.create(LocalTrackPublication.prototype);

	return publication as LocalTrackPublication;
}

describe('AudioTrack and VideoTrack', () => {
	const participant = new Participant('PA_ada', 'ada', 'Ada');
	const isSubscribed = ref(true);
	const track = shallowRef<Track | undefined>(undefined);
	const publication = shallowRef<TrackPublication | undefined>(undefined);
	let remote: RemoteTrackPublication;
	let trackRef: TrackReference;

	beforeEach(() => {
		isSubscribed.value = true;
		track.value = undefined;
		remote = remotePublication();
		publication.value = remote;
		trackRef = {
			participant,
			source: Track.Source.Microphone,
			publication: remote,
		};
		vi.mocked(useMaybeTrackRefContext).mockReturnValue(undefined);
		vi.mocked(useMediaTrackBySourceOrName).mockReturnValue({
			isSubscribed,
			track,
			publication,
			isMuted: ref(false),
			attributes: ref({ 'data-lk-source': Track.Source.Microphone }),
		} as never);
	});

	describe('AudioTrack', () => {
		it('renders an audio element with the attributes of the track', () => {
			const wrapper = mount(AudioTrack, { props: { trackRef } });

			expect(wrapper.get('audio').attributes('data-lk-source')).toBe('microphone');
			expect(wrapper.emitted('subscriptionStatusChanged')).toEqual([[true]]);
		});

		it('reads the track reference from the context', () => {
			vi.mocked(useMaybeTrackRefContext).mockReturnValue(shallowRef(trackRef));

			mount(AudioTrack);

			const props = vi.mocked(useMediaTrackBySourceOrName).mock.calls[0]?.[0];

			expect(props?.observerOptions).toBe(trackRef);
		});

		it('throws without a track reference', () => {
			mount(AudioTrack);

			const props = vi.mocked(useMediaTrackBySourceOrName).mock.calls[0]?.[0];

			expect(() => props?.observerOptions).toThrow(
				'AudioTrack needs a trackRef prop or a track reference context.',
			);
		});

		it('sets the volume of a remote track', () => {
			const audioTrack = remoteAudioTrack();

			track.value = audioTrack;
			mount(AudioTrack, { props: { trackRef, volume: 0.5 } });

			expect(audioTrack.setVolume).toHaveBeenCalledWith(0.5);
		});

		it('silences a remote track while the output of the room is off', async () => {
			const room = new Room();
			const audioTrack = remoteAudioTrack();

			track.value = audioTrack;
			mount(RoomContextProvider, {
				props: { room },
				slots: { default: () => h(AudioTrack, { trackRef }) },
			});

			expect(audioTrack.setVolume).not.toHaveBeenCalled();

			getAudioOutputState(room).value = false;
			await nextTick();

			expect(audioTrack.setVolume).toHaveBeenLastCalledWith(0);

			getAudioOutputState(room).value = true;
			await nextTick();

			expect(audioTrack.setVolume).toHaveBeenLastCalledWith(1);
		});

		it('restores the volume of its prop when the output comes back', async () => {
			const room = new Room();
			const audioTrack = remoteAudioTrack();

			getAudioOutputState(room).value = false;
			track.value = audioTrack;
			mount(RoomContextProvider, {
				props: { room },
				slots: { default: () => h(AudioTrack, { trackRef, volume: 0.4 }) },
			});

			expect(audioTrack.setVolume).toHaveBeenLastCalledWith(0);

			getAudioOutputState(room).value = true;
			await nextTick();

			expect(audioTrack.setVolume).toHaveBeenLastCalledWith(0.4);
		});

		it('warns when the volume is set on a local track', () => {
			const warn = vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});

			track.value = { kind: Track.Kind.Audio } as unknown as Track;
			mount(AudioTrack, { props: { trackRef, volume: 0.5 } });

			expect(warn).toHaveBeenCalledWith(
				'AudioTrack: the volume can only be set on a remote audio track.',
			);
		});

		it('mutes a remote publication', async () => {
			const wrapper = mount(AudioTrack, { props: { trackRef, muted: true } });

			expect(vi.mocked(remote.setEnabled)).toHaveBeenCalledWith(false);

			await wrapper.setProps({ muted: false });

			expect(vi.mocked(remote.setEnabled)).toHaveBeenLastCalledWith(true);
		});

		it('warns when a local publication is muted', () => {
			const warn = vi.spyOn(componentsCore.log, 'warn').mockImplementation(() => {});

			publication.value = localPublication();
			mount(AudioTrack, { props: { trackRef, muted: true } });

			expect(warn).toHaveBeenCalledWith('AudioTrack: only a remote track can be muted.');
		});
	});

	describe('VideoTrack', () => {
		it('renders a muted inline video element', () => {
			const video = mount(VideoTrack, { props: { trackRef } }).get('video');

			expect(video.element.muted).toBe(true);
			expect(video.attributes('playsinline')).toBeDefined();
		});

		it('emits the participant and the publication on click', async () => {
			const wrapper = mount(VideoTrack, { props: { trackRef } });

			await wrapper.get('video').trigger('click');

			expect(wrapper.emitted('trackClick')).toEqual([[{ participant, track: publication.value }]]);
			expect(wrapper.emitted('subscriptionStatusChanged')).toEqual([[true]]);
		});

		it('reports subscription changes', async () => {
			const wrapper = mount(VideoTrack, { props: { trackRef } });

			isSubscribed.value = false;
			await nextTick();

			expect(wrapper.emitted('subscriptionStatusChanged')).toEqual([[true], [false]]);
		});

		it('unsubscribes a managed remote track on unmount', () => {
			const wrapper = mount(VideoTrack, { props: { trackRef, manageSubscription: true } });
			wrapper.unmount();

			expect(remote.setSubscribed).toHaveBeenCalledWith(false);
		});

		it('leaves the subscription alone when it does not manage it', () => {
			const wrapper = mount(VideoTrack, { props: { trackRef } });
			wrapper.unmount();

			expect(remote.setSubscribed).not.toHaveBeenCalled();
		});

		it('renders inside a parent that passes the track reference', () => {
			vi.mocked(useMaybeTrackRefContext).mockReturnValue(shallowRef(trackRef));

			const wrapper = mount({ render: () => h(VideoTrack) });

			expect(wrapper.find('video').exists()).toBe(true);
		});
	});
});
