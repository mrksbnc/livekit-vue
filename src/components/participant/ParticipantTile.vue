<script setup lang="ts">
import ParticipantContextProvider from '@/components/context/ParticipantContextProvider.vue';
import TrackRefContextProvider from '@/components/context/TrackRefContextProvider.vue';
import FocusToggle from '@/components/controls/FocusToggle.vue';
import LockLockedIcon from '@/components/icons/LockLockedIcon.vue';
import ParticipantPlaceholder from '@/components/icons/ParticipantPlaceholder.vue';
import ScreenShareIcon from '@/components/icons/ScreenShareIcon.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useIsEncrypted } from '@/composables/useIsEncrypted';
import { useParticipantTile } from '@/composables/useParticipantTile';
import { useMaybeFeatureContext } from '@/context/feature.context';
import { useMaybeLayoutContext } from '@/context/layout.context';
import { useMaybeTrackRefContext } from '@/context/track_reference.context';
import {
  isTrackReference,
  isTrackReferencePinned,
  type ParticipantClickEvent,
  type TrackReferenceOrPlaceholder,
} from '@livekit/components-core';
import { Track } from 'livekit-client';
import { computed } from 'vue';
import AudioTrack from './AudioTrack.vue';
import ConnectionQualityIndicator from './ConnectionQualityIndicator.vue';
import ParticipantName from './ParticipantName.vue';
import TrackMutedIndicator from './TrackMutedIndicator.vue';
import VideoTrack from './VideoTrack.vue';

export type ParticipantTileProps = LkStyleProps & {
  /** The track to show. Defaults to the track reference from the context. */
  trackRef?: TrackReferenceOrPlaceholder;
  /** Stops the tile from marking the participant as speaking. */
  disableSpeakingIndicator?: boolean;
};

const props = withDefaults(defineProps<ParticipantTileProps>(), {
  trackRef: undefined,
  disableSpeakingIndicator: undefined,
});

const emit = defineEmits<{ participantClick: [event: ParticipantClickEvent] }>();

defineSlots<{
  /** Replaces the video, placeholder and metadata. The focus toggle stays. */
  default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown;
}>();

const contextTrackRef = useMaybeTrackRefContext();
const trackReference = computed<TrackReferenceOrPlaceholder>(() => {
  const trackRef = props.trackRef ?? contextTrackRef?.value;
  if (!trackRef) {
    throw new Error('ParticipantTile needs a trackRef prop or a track reference context.');
  }
  return trackRef;
});

const { attributes, onClick } = useParticipantTile({
  trackRef: trackReference.value,
  get disableSpeakingIndicator() {
    return props.disableSpeakingIndicator;
  },
  onParticipantClick: (event) => emit('participantClick', event),
});
const { isEncrypted } = useIsEncrypted({ participant: trackReference.value.participant });

const layoutContext = useMaybeLayoutContext();
const featureContext = useMaybeFeatureContext();
const autoSubscription = computed<boolean>(() => featureContext?.value.autoSubscription ?? false);

const media = computed<'video' | 'audio' | undefined>(() => {
  const trackRef = trackReference.value;
  if (!isTrackReference(trackRef)) return undefined;
  const isVideo =
    trackRef.publication?.kind === 'video' ||
    trackRef.source === Track.Source.Camera ||
    trackRef.source === Track.Source.ScreenShare;
  return isVideo ? 'video' : 'audio';
});

const microphoneRef = computed<TrackReferenceOrPlaceholder>(() => ({
  participant: trackReference.value.participant,
  source: Track.Source.Microphone,
}));

function handleSubscribe(subscribed: boolean): void {
  const pin = layoutContext?.value?.pin;
  if (
    trackReference.value.source &&
    !subscribed &&
    pin &&
    isTrackReferencePinned(trackReference.value, pin.state.value)
  ) {
    pin.dispatch({ msg: 'clear_pin' });
  }
}

const styleAttrs = useStyleAttrs(props, () => ['lk-participant-tile']);
</script>

<template>
  <div v-bind="{ ...styleAttrs, ...attributes }" @click="onClick">
    <TrackRefContextProvider :track-ref="trackReference">
      <ParticipantContextProvider :participant="trackReference.participant">
        <slot :track-ref="trackReference">
          <VideoTrack
            v-if="media === 'video' && isTrackReference(trackReference)"
            :track-ref="trackReference"
            :manage-subscription="autoSubscription"
            @subscription-status-changed="handleSubscribe"
          />
          <AudioTrack
            v-else-if="media === 'audio' && isTrackReference(trackReference)"
            :track-ref="trackReference"
            @subscription-status-changed="handleSubscribe"
          />
          <div class="lk-participant-placeholder">
            <ParticipantPlaceholder />
          </div>
          <div class="lk-participant-metadata">
            <div class="lk-participant-metadata-item">
              <template v-if="trackReference.source === Track.Source.Camera">
                <LockLockedIcon v-if="isEncrypted" class="lk-participant-encrypted" />
                <TrackMutedIndicator :track-ref="microphoneRef" show="muted" />
                <ParticipantName />
              </template>
              <template v-else>
                <ScreenShareIcon class="lk-participant-screen-share" />
                <ParticipantName>&apos;s screen</ParticipantName>
              </template>
            </div>
            <ConnectionQualityIndicator class="lk-participant-metadata-item" />
          </div>
        </slot>
        <FocusToggle :track-ref="trackReference" />
      </ParticipantContextProvider>
    </TrackRefContextProvider>
  </div>
</template>
