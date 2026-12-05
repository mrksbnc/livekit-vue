import {
	DataTopic,
	ParticipantAgentAttributes,
	type TextStreamData,
} from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';

import { useTextStream } from './useTextStream.ts';

export interface UseTranscriptionsProps {
	readonly room?: Room;
	readonly participantIdentities?: MaybeRefOrGetter<string[] | undefined>;
	readonly trackSids?: MaybeRefOrGetter<string[] | undefined>;
}

export interface UseTranscriptions {
	readonly transcriptions: ComputedRef<TextStreamData[]>;
}

function matchesFilters(
	stream: TextStreamData,
	identities: string[] | undefined,
	trackSids: string[] | undefined,
): boolean {
	const matchesIdentity =
		identities === undefined || identities.includes(stream.participantInfo.identity);
	const transcribedTrackId =
		stream.streamInfo.attributes?.[ParticipantAgentAttributes.TranscribedTrackId] ?? '';
	const matchesTrack = trackSids === undefined || trackSids.includes(transcribedTrackId);

	return matchesIdentity && matchesTrack;
}

export function useTranscriptions(props: UseTranscriptionsProps = {}): UseTranscriptions {
	const { textStreams } = useTextStream({ topic: DataTopic.TRANSCRIPTION, room: props.room });

	const transcriptions = computed<TextStreamData[]>(() => {
		const identities = toValue(props.participantIdentities);
		const trackSids = toValue(props.trackSids);

		return textStreams.value.filter((stream) => {
			return matchesFilters(stream, identities, trackSids);
		});
	});

	const result: UseTranscriptions = {
		transcriptions,
	};

	return result;
}
