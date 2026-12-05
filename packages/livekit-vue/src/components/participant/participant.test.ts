import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Participant, Room, Track } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';
import { effectScope, h, nextTick, shallowRef, type Component } from 'vue';

import {
	BarVisualizer,
	ConnectionQualityIndicator,
	FocusToggle,
	LayoutContextProvider,
	ParticipantAudioTile,
	ParticipantContextProvider,
	ParticipantName,
	ParticipantTile,
	RaisedHandIndicator,
	RoomContextProvider,
	TrackMutedIndicator,
} from '#/components/index.ts';
import type { BarVisualizerBarAttrs } from '#/components/index.ts';
import { useBarAnimator } from '#/composables/useBarAnimator.ts';

import { addRemote, lowerHandOf, raiseHandOf } from '../../../test/raised-hand.ts';

function participant(identity: string, name?: string): Participant {
	return new Participant(`PA_${identity}`, identity, name);
}

function camera(p: Participant): TrackReferenceOrPlaceholder {
	return { participant: p, source: Track.Source.Camera };
}

function inRoom(component: Component, props: Record<string, unknown>): VueWrapper {
	return mount(RoomContextProvider, {
		props: { room: new Room() },
		slots: { default: () => h(component, props) },
	});
}

describe('ParticipantTile', () => {
	it('renders the placeholder, the name and the state attributes', () => {
		const wrapper = inRoom(ParticipantTile, { trackRef: camera(participant('ada', 'Ada')) });
		const tile = wrapper.get('.lk-participant-tile');

		expect(tile.attributes('data-lk-source')).toBe('camera');
		expect(tile.attributes('data-lk-speaking')).toBe('false');
		expect(wrapper.find('.lk-participant-placeholder').exists()).toBe(true);
		expect(wrapper.get('.lk-participant-name').text()).toBe('Ada');
		expect(wrapper.find('.lk-focus-toggle').exists()).toBe(false);
		expect(wrapper.find('video').exists()).toBe(false);
	});

	it('renders the pin button inside a layout context', async () => {
		const wrapper = mount(RoomContextProvider, {
			props: { room: new Room() },
			slots: {
				default: () =>
					h(LayoutContextProvider, null, {
						default: () => h(ParticipantTile, { trackRef: camera(participant('ada', 'Ada')) }),
					}),
			},
		});
		const button = wrapper.get('.lk-focus-toggle');

		expect(button.attributes('aria-label')).toBe('Pin');
		expect(button.attributes('title')).toBe('Pin');

		await button.trigger('click');

		expect(button.attributes('aria-label')).toBe('Unpin');
		expect(button.attributes('aria-pressed')).toBe('true');
	});

	it('shows the state of the new participant when the track reference changes', async () => {
		const ada = participant('ada', 'Ada');
		const bo = participant('bo', 'Bo');
		const trackRef = shallowRef<TrackReferenceOrPlaceholder>(camera(ada));
		const pinned = vi.fn();
		const wrapper = mount(RoomContextProvider, {
			props: { room: new Room() },
			slots: {
				default: () =>
					h(
						LayoutContextProvider,
						{ onPinChange: pinned },
						{
							default: () => h(ParticipantTile, { trackRef: trackRef.value }),
						},
					),
			},
		});

		trackRef.value = camera(bo);
		await nextTick();
		expect(wrapper.get('.lk-participant-name').text()).toBe('Bo');

		// Only the participant of the tile speaks now, and not the one it showed before.
		bo.setIsSpeaking(true);
		await nextTick();
		expect(wrapper.get('.lk-participant-tile').attributes('data-lk-speaking')).toBe('true');

		ada.setIsSpeaking(true);
		bo.setIsSpeaking(false);
		await nextTick();
		expect(wrapper.get('.lk-participant-tile').attributes('data-lk-speaking')).toBe('false');

		await wrapper.get('.lk-focus-toggle').trigger('click');
		expect(pinned).toHaveBeenLastCalledWith([expect.objectContaining({ participant: bo })]);
	});

	it('names a screen share after its owner', () => {
		const wrapper = inRoom(ParticipantTile, {
			trackRef: { participant: participant('ada', 'Ada'), source: Track.Source.ScreenShare },
		});
		expect(wrapper.get('.lk-participant-name').text()).toBe("Ada's screen");
	});

	it('emits participantClick with the participant', async () => {
		const p = participant('ada');
		const wrapper = inRoom(ParticipantTile, { trackRef: camera(p) });
		await wrapper.get('.lk-participant-tile').trigger('click');

		const tile = wrapper.findComponent(ParticipantTile);
		expect(tile.emitted('participantClick')?.[0]?.[0]).toMatchObject({ participant: p });
	});

	it('lets the default slot replace the contents', () => {
		const wrapper = mount(RoomContextProvider, {
			props: { room: new Room() },
			slots: {
				default: () =>
					h(
						ParticipantTile,
						{ trackRef: camera(participant('ada')) },
						{ default: () => h('p', { class: 'custom' }, 'custom') },
					),
			},
		});
		expect(wrapper.find('.custom').exists()).toBe(true);
		expect(wrapper.find('.lk-participant-placeholder').exists()).toBe(false);
	});
});

describe('ParticipantAudioTile', () => {
	it('renders seven bars and the metadata', () => {
		const wrapper = inRoom(ParticipantAudioTile, {
			trackRef: { participant: participant('ada', 'Ada'), source: Track.Source.Microphone },
		});
		expect(wrapper.findAll('.lk-audio-bar')).toHaveLength(7);
		expect(wrapper.get('.lk-participant-name').text()).toBe('Ada');
	});
});

describe('participant indicators', () => {
	it('ParticipantName falls back to the identity', () => {
		const wrapper = mount(ParticipantName, { props: { participant: participant('ada') } });
		expect(wrapper.text()).toBe('ada');
	});

	it('ParticipantName reads the participant from the context', () => {
		const wrapper = mount(ParticipantContextProvider, {
			props: { participant: participant('ada', 'Ada') },
			slots: { default: () => h(ParticipantName) },
		});
		expect(wrapper.get('[data-lk-participant-name]').text()).toBe('Ada');
	});

	it('ConnectionQualityIndicator shows an unknown quality', () => {
		const wrapper = mount(ConnectionQualityIndicator, {
			props: { participant: participant('ada') },
		});
		expect(wrapper.attributes('data-lk-quality')).toBe('unknown');
		expect(wrapper.find('svg').exists()).toBe(true);
	});

	it('TrackMutedIndicator treats an unpublished track as muted and hides by the show prop', () => {
		const trackRef = { participant: participant('ada'), source: Track.Source.Microphone };
		const always = mount(TrackMutedIndicator, { props: { trackRef } });
		expect(always.attributes('data-lk-muted')).toBe('true');

		const mutedOnly = mount(TrackMutedIndicator, { props: { trackRef, show: 'muted' } });
		expect(mutedOnly.find('.lk-track-muted-indicator').exists()).toBe(true);

		const unmutedOnly = mount(TrackMutedIndicator, { props: { trackRef, show: 'unmuted' } });
		expect(unmutedOnly.find('.lk-track-muted-indicator').exists()).toBe(false);
	});

	it('FocusToggle labels its state', () => {
		const wrapper = mount(FocusToggle, { props: { trackRef: camera(participant('ada')) } });
		expect(wrapper.attributes('aria-pressed')).toBe('false');
		expect(wrapper.attributes('aria-label')).toBe('Pin');
	});
});

describe('RaisedHandIndicator', () => {
	it('shows only while the hand is up', async () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');
		const wrapper = mount(RaisedHandIndicator, { props: { participant: ada } });

		expect(wrapper.find('.lk-raised-hand-indicator').exists()).toBe(false);

		raiseHandOf(room, ada, 1);
		await nextTick();

		expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Raised hand');

		lowerHandOf(room, ada);
		await nextTick();

		expect(wrapper.find('.lk-raised-hand-indicator').exists()).toBe(false);
	});

	it('takes its name from the label', () => {
		const room = new Room();
		const ada = addRemote(room, 'ada');

		raiseHandOf(room, ada, 1);

		const wrapper = mount(RaisedHandIndicator, { props: { participant: ada, label: 'Hand' } });

		expect(wrapper.attributes('aria-label')).toBe('Hand');
	});

	it.each([
		[ParticipantTile, Track.Source.Camera, 1],
		[ParticipantTile, Track.Source.ScreenShare, 0],
		[ParticipantAudioTile, Track.Source.Microphone, 1],
	])('shows in a tile (%#)', (tile, source, count) => {
		const room = new Room();
		const ada = addRemote(room, 'ada');

		raiseHandOf(room, ada, 1);

		const wrapper = inRoom(tile, { trackRef: { participant: ada, source } });

		expect(wrapper.findAll('.lk-raised-hand-indicator')).toHaveLength(count);
	});
});

describe('BarVisualizer', () => {
	it('renders one bar per count and passes the bar attributes to the slot', () => {
		const wrapper = mount(BarVisualizer, {
			props: { barCount: 5, state: 'speaking', track: undefined },
			slots: {
				default: (props: { attrs: BarVisualizerBarAttrs }) => h('i', { ...props.attrs }),
			},
		});
		const bars = wrapper.findAll('i.lk-audio-bar');
		expect(bars).toHaveLength(5);
		expect(bars[0]?.attributes('data-lk-highlighted')).toBe('true');
		expect(bars[0]?.attributes('style')).toContain('height: 20%');
		expect(wrapper.attributes('data-lk-va-state')).toBe('speaking');
	});
});

function animator(state: Parameters<typeof useBarAnimator>[0]['state']): number[] {
	const scope = effectScope();
	const result = scope.run(() => useBarAnimator({ state, columns: 5, interval: 1000 }))!;

	scope.stop();

	return result.highlightedIndices.value;
}

describe('useBarAnimator', () => {
	it('highlights every bar while speaking or without a state', () => {
		expect(animator('speaking')).toEqual([0, 1, 2, 3, 4]);
		expect(animator(undefined)).toEqual([0, 1, 2, 3, 4]);
	});

	it('starts listening on the middle bar and connecting from both ends', () => {
		expect(animator('listening')).toEqual([2]);
		expect(animator('connecting')).toEqual([0, 4]);
	});

	it('highlights nothing while idle', () => {
		expect(animator('idle')).toEqual([]);
	});
});
