import { sortParticipants } from '@livekit/components-core';
import type { Participant } from 'livekit-client';
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { useSpeakingParticipants } from './useSpeakingParticipants';

export type UseSortedParticipants = {
  sortedParticipants: ComputedRef<Participant[]>;
};

export type UseSortedParticipantsProps = {
  /** The participants to sort. Pass a ref or getter to sort a list that changes. */
  participants: MaybeRefOrGetter<Participant[]>;
};

/**
 * Sorts participants by speaking activity, audio level and join time. The order updates when the
 * list or the active speakers change.
 */
export function useSortedParticipants(props: UseSortedParticipantsProps): UseSortedParticipants {
  const { activeSpeakers } = useSpeakingParticipants();

  const sortedParticipants = computed<Participant[]>(() => {
    // Reading the active speakers makes the order follow them.
    void activeSpeakers.value;
    return sortParticipants([...toValue(props.participants)]);
  });

  return { sortedParticipants };
}
