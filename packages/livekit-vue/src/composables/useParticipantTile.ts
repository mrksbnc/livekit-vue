import type { ParticipantClickEvent, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { Track } from 'livekit-client';
import { computed, type ComputedRef } from 'vue';

import { useEnsureTrackRef } from '#/context/track-reference.context.ts';

import { useFacingMode, type FacingMode } from './useFacingMode.ts';
import { useIsMuted } from './useIsMuted.ts';
import { useIsSpeaking } from './useIsSpeaking.ts';

export interface ParticipantTileAttributes {
	readonly 'data-lk-audio-muted': boolean;
	readonly 'data-lk-video-muted': boolean;
	readonly 'data-lk-speaking': boolean;
	readonly 'data-lk-local-participant': boolean;
	readonly 'data-lk-source': Track.Source;
	readonly 'data-lk-facing-mode': FacingMode;
}

export interface UseParticipantTileProps {
	readonly trackRef?: TrackReferenceOrPlaceholder;
	readonly disableSpeakingIndicator?: boolean;
	readonly onParticipantClick?: (event: ParticipantClickEvent) => void;
}

export interface UseParticipantTile {
	readonly attributes: ComputedRef<ParticipantTileAttributes>;
	readonly onClick: () => void;
}

export function useParticipantTile(props: UseParticipantTileProps): UseParticipantTile {
	const trackReference = useEnsureTrackRef(() => props.trackRef);

	const micRef = computed<TrackReferenceOrPlaceholder>(() => {
		return {
			participant: trackReference.value.participant,
			source: Track.Source.Microphone,
			publication: trackReference.value.participant.getTrackPublication(Track.Source.Microphone),
		};
	});

	// Getters, so that each state follows the track reference of the tile.
	const { isMuted: isVideoMuted } = useIsMuted({
		get sourceOrTrackRef() {
			return trackReference.value;
		},
	});
	const { isMuted: isAudioMuted } = useIsMuted({
		get sourceOrTrackRef() {
			return micRef.value;
		},
	});
	const { isSpeaking } = useIsSpeaking({
		get participant() {
			return trackReference.value.participant;
		},
	});
	const { facingMode } = useFacingMode({
		get trackReference() {
			return trackReference.value;
		},
	});

	const attributes = computed<ParticipantTileAttributes>(() => {
		return {
			'data-lk-audio-muted': isAudioMuted.value,
			'data-lk-video-muted': isVideoMuted.value,
			'data-lk-speaking': props.disableSpeakingIndicator === true ? false : isSpeaking.value,
			'data-lk-local-participant': trackReference.value.participant.isLocal,
			'data-lk-source': trackReference.value.source,
			'data-lk-facing-mode': facingMode.value,
		};
	});

	function onClick(): void {
		if (props.onParticipantClick === undefined) {
			return;
		}

		const track =
			trackReference.value.publication ??
			trackReference.value.participant.getTrackPublication(trackReference.value.source);

		props.onParticipantClick({
			participant: trackReference.value.participant,
			track,
		});
	}

	const result: UseParticipantTile = {
		attributes,
		onClick,
	};

	return result;
}
