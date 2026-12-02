<script setup lang="ts">
import type { MessageFormatter } from '@/components/chat/chat.utils';
import CarouselLayout from '@/components/layout/CarouselLayout.vue';
import FocusLayout from '@/components/layout/FocusLayout.vue';
import FocusLayoutContainer from '@/components/layout/FocusLayoutContainer.vue';
import GridLayout from '@/components/layout/GridLayout.vue';
import LayoutContextProvider from '@/components/layout/LayoutContextProvider.vue';
import ConnectionStateToast from '@/components/room/ConnectionStateToast.vue';
import RoomAudioRenderer from '@/components/room/RoomAudioRenderer.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { usePinnedTracks } from '@/composables/usePinnedTracks';
import { useTracks } from '@/composables/useTracks';
import { createLayoutContext } from '@/context/layout.context';
import {
  isEqualTrackRef,
  isTrackReference,
  isWeb,
  type MessageDecoder,
  type MessageEncoder,
  type TrackReference,
  type TrackReferenceOrPlaceholder,
  type WidgetState,
} from '@livekit/components-core';
import { RoomEvent, Track } from 'livekit-client';
import { computed, ref, shallowRef, watch } from 'vue';
import Chat from './Chat.vue';
import ControlBar from './ControlBar.vue';

export type VideoConferenceProps = LkStyleProps & {
  chatMessageFormatter?: MessageFormatter;
  chatMessageEncoder?: MessageEncoder;
  chatMessageDecoder?: MessageDecoder;
};

const props = withDefaults(defineProps<VideoConferenceProps>(), {
  chatMessageFormatter: undefined,
  chatMessageEncoder: undefined,
  chatMessageDecoder: undefined,
});

const slots = defineSlots<{
  /** A settings panel. The control bar shows a settings toggle when this slot is set. */
  settings?: () => unknown;
}>();

const widgetState = ref<WidgetState>({ showChat: false, unreadMessages: 0, showSettings: false });

const { trackReferences: tracks } = useTracks(
  [
    { source: Track.Source.Camera, withPlaceholder: true },
    { source: Track.Source.ScreenShare, withPlaceholder: false },
  ],
  { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged], onlySubscribed: false },
);

const layoutContext = createLayoutContext();
const { pinnedTracks } = usePinnedTracks({ context: layoutContext });

const focusTrack = computed<TrackReferenceOrPlaceholder | undefined>(() => pinnedTracks.value[0]);
const carouselTracks = computed<TrackReferenceOrPlaceholder[]>(() =>
  tracks.value.filter((track) => !isEqualTrackRef(track, focusTrack.value)),
);
const screenShareTracks = computed<TrackReference[]>(() =>
  tracks.value
    .filter(isTrackReference)
    .filter((track) => track.publication.source === Track.Source.ScreenShare),
);

// Focuses the first subscribed screen share, unless a pin is already set, and clears the focus
// when that share ends.
const lastAutoFocusedScreenShare = shallowRef<TrackReference | null>(null);
watch(
  () =>
    [
      screenShareTracks.value
        .map((track) => `${track.publication.trackSid}_${track.publication.isSubscribed}`)
        .join(),
      focusTrack.value?.publication?.trackSid,
      tracks.value,
    ] as const,
  () => {
    const shares = screenShareTracks.value;
    const { pin } = layoutContext;
    if (
      shares.some((track) => track.publication.isSubscribed) &&
      lastAutoFocusedScreenShare.value === null
    ) {
      pin.dispatch({ msg: 'set_pin', trackReference: shares[0]! });
      lastAutoFocusedScreenShare.value = shares[0]!;
    } else if (
      lastAutoFocusedScreenShare.value &&
      !shares.some(
        (track) =>
          track.publication.trackSid === lastAutoFocusedScreenShare.value?.publication.trackSid,
      )
    ) {
      pin.dispatch({ msg: 'clear_pin' });
      lastAutoFocusedScreenShare.value = null;
    }

    // A pinned placeholder becomes the real track once it is published.
    const focus = focusTrack.value;
    if (focus && !isTrackReference(focus)) {
      const updated = tracks.value.find(
        (track) =>
          track.participant.identity === focus.participant.identity &&
          track.source === focus.source,
      );
      if (updated !== focus && isTrackReference(updated)) {
        pin.dispatch({ msg: 'set_pin', trackReference: updated });
      }
    }
  },
  { immediate: true },
);

const web = isWeb();
const styleAttrs = useStyleAttrs(props, () => ['lk-video-conference']);
</script>

<template>
  <div v-bind="styleAttrs">
    <LayoutContextProvider
      v-if="web"
      :value="layoutContext"
      @widget-change="(state) => (widgetState = state)"
    >
      <div class="lk-video-conference-inner">
        <div v-if="!focusTrack" class="lk-grid-layout-wrapper">
          <GridLayout :tracks="tracks" />
        </div>
        <div v-else class="lk-focus-layout-wrapper">
          <FocusLayoutContainer>
            <CarouselLayout :tracks="carouselTracks" />
            <FocusLayout :track-ref="focusTrack" />
          </FocusLayoutContainer>
        </div>
        <ControlBar :controls="{ chat: true, settings: !!slots.settings }" />
      </div>
      <Chat
        :style="{ display: widgetState.showChat ? 'grid' : 'none' }"
        :message-formatter="chatMessageFormatter"
        :message-encoder="chatMessageEncoder"
        :message-decoder="chatMessageDecoder"
      />
      <div
        v-if="slots.settings"
        class="lk-settings-menu-modal"
        :style="{ display: widgetState.showSettings ? 'block' : 'none' }"
      >
        <slot name="settings" />
      </div>
    </LayoutContextProvider>
    <RoomAudioRenderer />
    <ConnectionStateToast />
  </div>
</template>
