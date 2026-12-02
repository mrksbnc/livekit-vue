import {
  DataTopic,
  ParticipantAgentAttributes,
  type TextStreamData,
} from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { useTextStream } from './useTextStream';

export type UseTranscriptionsProps = {
  /** The room to use in place of the room context. */
  room?: Room;
  /** Keeps only the transcriptions of these participants. */
  participantIdentities?: MaybeRefOrGetter<string[] | undefined>;
  /** Keeps only the transcriptions of these tracks. */
  trackSids?: MaybeRefOrGetter<string[] | undefined>;
};

export type UseTranscriptions = {
  /** The transcriptions received so far, oldest first. */
  transcriptions: ComputedRef<TextStreamData[]>;
};

/**
 * Collects the transcriptions sent on the `lk.transcription` topic, such as an agent's speech
 * and the speech-to-text of the local user.
 *
 * @example
 * ```ts
 * const { transcriptions } = useTranscriptions();
 * ```
 */
export function useTranscriptions(props: UseTranscriptionsProps = {}): UseTranscriptions {
  const { textStreams } = useTextStream({ topic: DataTopic.TRANSCRIPTION, room: props.room });

  const transcriptions = computed<TextStreamData[]>(() => {
    const identities = toValue(props.participantIdentities);
    const trackSids = toValue(props.trackSids);
    return textStreams.value.filter(
      (stream) =>
        (!identities || identities.includes(stream.participantInfo.identity)) &&
        (!trackSids ||
          trackSids.includes(
            stream.streamInfo.attributes?.[ParticipantAgentAttributes.TranscribedTrackId] ?? '',
          )),
    );
  });

  return { transcriptions };
}
