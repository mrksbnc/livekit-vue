<script setup lang="ts">
import AudioTrack from '@/components/participant/AudioTrack.vue';
import { useTracks } from '@/composables/useTracks';
import {
  getTrackReferenceId,
  isTrackReference,
  type TrackReference,
} from '@livekit/components-core';
import { Track, type Room } from 'livekit-client';
import { computed } from 'vue';

export type RoomAudioRendererProps = {
  /** The room to play. Defaults to the room from the context. */
  room?: Room;
  /** The volume of every track, from `0` to `1`. */
  volume?: number;
  /** Mutes every track while true. The server then stops sending their data. */
  muted?: boolean;
};

const props = withDefaults(defineProps<RoomAudioRendererProps>(), {
  room: undefined,
  volume: undefined,
  muted: undefined,
});

const { trackReferences } = useTracks(
  [Track.Source.Microphone, Track.Source.ScreenShareAudio, Track.Source.Unknown],
  { updateOnlyOn: [], onlySubscribed: true, room: props.room },
);

const audioTracks = computed<TrackReference[]>(() =>
  trackReferences.value
    .filter(isTrackReference)
    .filter((ref) => !ref.participant.isLocal && ref.publication.kind === Track.Kind.Audio),
);
</script>

<template>
  <div class="lk-room-audio-renderer" hidden>
    <AudioTrack
      v-for="trackRef in audioTracks"
      :key="getTrackReferenceId(trackRef)"
      :track-ref="trackRef"
      :volume="volume"
      :muted="muted"
    />
  </div>
</template>
