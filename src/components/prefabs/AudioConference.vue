<script setup lang="ts">
import LayoutContextProvider from '@/components/layout/LayoutContextProvider.vue';
import ParticipantAudioTile from '@/components/participant/ParticipantAudioTile.vue';
import TrackLoop from '@/components/room/TrackLoop.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useTracks } from '@/composables/useTracks';
import type { WidgetState } from '@livekit/components-core';
import { Track } from 'livekit-client';
import { ref } from 'vue';
import Chat from './Chat.vue';
import ControlBar from './ControlBar.vue';

export type AudioConferenceProps = LkStyleProps;

const props = defineProps<AudioConferenceProps>();

const widgetState = ref<WidgetState>({ showChat: false, unreadMessages: 0 });

const { trackReferences: audioTracks } = useTracks([Track.Source.Microphone]);

const styleAttrs = useStyleAttrs(props, () => ['lk-audio-conference']);
</script>

<template>
  <LayoutContextProvider @widget-change="(state) => (widgetState = state)">
    <div v-bind="styleAttrs">
      <div class="lk-audio-conference-stage">
        <TrackLoop :tracks="audioTracks">
          <ParticipantAudioTile />
        </TrackLoop>
      </div>
      <ControlBar :controls="{ microphone: true, screenShare: false, camera: false, chat: true }" />
      <Chat v-if="widgetState.showChat" />
    </div>
  </LayoutContextProvider>
</template>
