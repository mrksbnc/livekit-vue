import * as componentsCore from '@livekit/components-core';
import type { TrackReference } from '@livekit/components-core';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import {
	Participant,
	LocalTrackPublication,
	RemoteAudioTrack,
	RemoteTrackPublication,
	Room,
	Track,
	type TrackPublication,
} from 'livekit-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

// The tests share the refs of the mocked track, so a component of one test must not live on into
// the next one.
enableAutoUnmount(afterEach);

/** Lets the time of the fake timers pass, and then the watchers of Vue run. */
async function wait(milliseconds: number): Promise<void> {
	vi.advanceTimersByTime(milliseconds);
	await nextTick();
}

type IntersectionCallback = ConstructorParameters<typeof IntersectionObserver>[0];

/**
 * Replaces the observer of the test setup, which never reports. The function that it returns
 * reports whether the element is in view, or reports no entry. It reports to the observer that
 * was made last, or to the one with the given number, which counts from 0.
 */
function stubIntersectionObserver(): (isIntersecting?: boolean, observer?: number) => void {
	const reports: IntersectionCallback[] = [];

	class TestIntersectionObserver {
		public readonly disconnect = vi.fn();
		public readonly observe = vi.fn();
		public readonly takeRecords = vi.fn(() => []);
		public readonly unobserve = vi.fn();

		public constructor(callback: IntersectionCallback) {
			reports.push(callback);
		}
	}

	vi.stubGlobal('IntersectionObserver', TestIntersectionObserver);

	return (isIntersecting, observer = reports.length - 1) => {
		const entries =
			isIntersecting === undefined ? [] : [{ isIntersecting } as IntersectionObserverEntry];

		reports[observer]?.(entries, {} as IntersectionObserver);
	};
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

	/** Mounts a video of the track, and waits for its observer. */
	async function mountVideo(manageSubscription: boolean): Promise<ReturnType<typeof mount>> {
		const wrapper = mount(VideoTrack, { props: { trackRef, manageSubscription } });

		await nextTick();

		return wrapper;
	}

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

		it('gives a track its volume back that a component silenced which is gone', async () => {
			const room = new Room();
			const audioTrack = remoteAudioTrack();

			getAudioOutputState(room).value = false;
			track.value = audioTrack;

			const first = mount(RoomContextProvider, {
				props: { room },
				slots: { default: () => h(AudioTrack, { trackRef }) },
			});

			expect(audioTrack.setVolume).toHaveBeenLastCalledWith(0);

			first.unmount();
			getAudioOutputState(room).value = true;
			await nextTick();

			expect(audioTrack.setVolume).toHaveBeenCalledOnce();

			mount(RoomContextProvider, {
				props: { room },
				slots: { default: () => h(AudioTrack, { trackRef }) },
			});

			expect(audioTrack.setVolume).toHaveBeenLastCalledWith(1);
			expect(audioTrack.setVolume).toHaveBeenCalledTimes(2);
		});

		it('restores the volume once when two components show the track', async () => {
			const room = new Room();
			const audioTrack = remoteAudioTrack();

			track.value = audioTrack;
			mount(RoomContextProvider, {
				props: { room },
				slots: { default: () => [h(AudioTrack, { trackRef }), h(AudioTrack, { trackRef })] },
			});

			getAudioOutputState(room).value = false;
			await nextTick();
			vi.mocked(audioTrack.setVolume).mockClear();

			getAudioOutputState(room).value = true;
			await nextTick();

			expect(audioTrack.setVolume).toHaveBeenCalledExactlyOnceWith(1);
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

	describe('VideoTrack that manages its subscription', () => {
		// The time that a video stays subscribed after it left the view.
		const KEEP_MILLISECONDS = 3000;
		let reportInView: (isIntersecting?: boolean, observer?: number) => void;

		async function report(isIntersecting?: boolean, observer?: number): Promise<void> {
			reportInView(isIntersecting, observer);
			await nextTick();
		}

		beforeEach(() => {
			vi.useFakeTimers();
			reportInView = stubIntersectionObserver();
		});

		afterEach(() => {
			vi.useRealTimers();
			vi.unstubAllGlobals();
		});

		it('subscribes when the video comes into view', async () => {
			mount(VideoTrack, { props: { trackRef, manageSubscription: true } });
			await nextTick();

			expect(remote.setSubscribed).not.toHaveBeenCalled();

			await report(true);

			expect(remote.setSubscribed).toHaveBeenCalledWith(true);
			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);
		});

		it('keeps the subscription for three seconds after the video left the view', async () => {
			mount(VideoTrack, { props: { trackRef, manageSubscription: true } });
			await nextTick();
			await report(true);
			await wait(KEEP_MILLISECONDS);

			await report(false);
			await wait(KEEP_MILLISECONDS - 1);

			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);

			await wait(1);

			expect(remote.setSubscribed).toHaveBeenLastCalledWith(false);
		});

		it('keeps the subscription of a video that comes back in time', async () => {
			mount(VideoTrack, { props: { trackRef, manageSubscription: true } });
			await nextTick();
			await report(true);
			await wait(KEEP_MILLISECONDS);

			await report(false);
			await wait(KEEP_MILLISECONDS - 1);
			await report(true);
			await wait(KEEP_MILLISECONDS * 2);

			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);
			expect(remote.setSubscribed).toHaveBeenLastCalledWith(true);
		});

		it('counts the three seconds from the last time the video left the view', async () => {
			mount(VideoTrack, { props: { trackRef, manageSubscription: true } });
			await nextTick();
			await report(true);
			await wait(KEEP_MILLISECONDS);

			await report(false);
			await wait(KEEP_MILLISECONDS - 1);
			await report(true);
			await report(false);
			await wait(KEEP_MILLISECONDS - 1);

			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);

			await wait(1);

			expect(remote.setSubscribed).toHaveBeenLastCalledWith(false);
		});

		it('unsubscribes a video that starts outside the view only after three seconds', async () => {
			mount(VideoTrack, { props: { trackRef, manageSubscription: true } });
			await nextTick();

			await report(false);

			expect(remote.setSubscribed).not.toHaveBeenCalled();

			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).toHaveBeenCalledExactlyOnceWith(false);
		});

		it('unsubscribes three seconds after the video was removed', async () => {
			const wrapper = await mountVideo(true);

			await report(true);
			wrapper.unmount();
			await wait(KEEP_MILLISECONDS - 1);

			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);

			await wait(1);

			expect(remote.setSubscribed).toHaveBeenLastCalledWith(false);
		});

		it('unsubscribes once when a video is removed that left the view before', async () => {
			const wrapper = await mountVideo(true);

			await report(false);
			await wait(KEEP_MILLISECONDS);
			wrapper.unmount();
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).toHaveBeenCalledExactlyOnceWith(false);
		});

		it('keeps the subscription while another video of the track is in view', async () => {
			await mountVideo(true);
			await mountVideo(true);

			await report(true, 0);
			await report(false, 1);
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);

			await report(false, 0);
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).toHaveBeenLastCalledWith(false);
		});

		it('keeps the subscription for a video that does not manage it', async () => {
			const managed = await mountVideo(true);
			const other = await mountVideo(false);

			await report(true, 0);
			await report(false, 0);
			await wait(KEEP_MILLISECONDS);
			managed.unmount();
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);

			other.unmount();
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);
		});

		it('unsubscribes for a video outside the view when the other video is removed', async () => {
			await mountVideo(true);

			const other = await mountVideo(false);

			await report(false, 0);
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).not.toHaveBeenCalled();

			other.unmount();

			expect(remote.setSubscribed).toHaveBeenCalledExactlyOnceWith(false);
		});

		it('keeps the subscription of a track that moves to the video of another layout', async () => {
			const managed = await mountVideo(true);

			await report(true);
			managed.unmount();
			await mountVideo(false);
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).not.toHaveBeenCalledWith(false);
		});

		it('subscribes again for a video that does not manage a track that was unsubscribed', async () => {
			await mountVideo(true);
			await report(false);
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).toHaveBeenLastCalledWith(false);

			await mountVideo(false);

			expect(remote.setSubscribed).toHaveBeenLastCalledWith(true);
		});

		it('leaves the subscription alone while the observer reports no entry', async () => {
			mount(VideoTrack, { props: { trackRef, manageSubscription: true } });
			await nextTick();

			await report();
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).not.toHaveBeenCalled();
		});

		it('leaves the subscription alone when it does not manage it', async () => {
			mount(VideoTrack, { props: { trackRef } });
			await nextTick();

			await report(true);
			await report(false);
			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).not.toHaveBeenCalled();
		});

		it('leaves a local track alone, in view and on unmount', async () => {
			const setSubscribed = vi.fn();
			const local = Object.assign(localPublication(), { setSubscribed });
			const wrapper = mount(VideoTrack, {
				props: { trackRef: { ...trackRef, publication: local }, manageSubscription: true },
			});
			await nextTick();

			await report(true);
			await report(false);
			await wait(KEEP_MILLISECONDS);
			wrapper.unmount();

			expect(setSubscribed).not.toHaveBeenCalled();
		});

		it('follows the track reference that its prop changes to', async () => {
			const next = remotePublication();
			const wrapper = mount(VideoTrack, { props: { trackRef, manageSubscription: true } });
			await nextTick();

			await wrapper.setProps({ trackRef: { ...trackRef, publication: next } });
			await report(true);

			expect(next.setSubscribed).toHaveBeenCalledWith(true);
			expect(remote.setSubscribed).not.toHaveBeenCalled();

			await wait(KEEP_MILLISECONDS);

			expect(remote.setSubscribed).not.toHaveBeenCalled();
		});
	});
});
