<script setup lang="ts">
import TrackToggle from '@/components/controls/TrackToggle.vue';
import ParticipantPlaceholder from '@/components/icons/ParticipantPlaceholder.vue';
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { usePersistentUserChoices } from '@/composables/usePersistentUserChoices';
import { usePreviewTracks } from '@/composables/usePreviewTracks';
import type { LocalUserChoices } from '@livekit/components-core';
import { facingModeFromLocalTrack, Track, type TrackProcessor } from 'livekit-client';
import { computed, ref, useTemplateRef, watch } from 'vue';
import MediaDeviceMenu from './MediaDeviceMenu.vue';

export type PreJoinProps = LkStyleProps & {
  /** Prefills the form. Saved choices win unless `persistUserChoices` is false. */
  defaults?: Partial<LocalUserChoices>;
  /** Decides whether the user may join. Defaults to requiring a username. */
  validate?: (values: LocalUserChoices) => boolean;
  /** Lists the current choices below the form. */
  debug?: boolean;
  joinLabel?: string;
  micLabel?: string;
  camLabel?: string;
  userLabel?: string;
  /** Saves the choices across sessions and loads them on mount. Defaults to true. */
  persistUserChoices?: boolean;
  /** A processor for the camera preview, such as a background blur. */
  videoProcessor?: TrackProcessor<Track.Kind.Video>;
};

const props = withDefaults(defineProps<PreJoinProps>(), {
  defaults: () => ({}),
  validate: undefined,
  debug: false,
  joinLabel: 'Join Room',
  micLabel: 'Microphone',
  camLabel: 'Camera',
  userLabel: 'Username',
  persistUserChoices: true,
  videoProcessor: undefined,
});

const emit = defineEmits<{
  /** The user joined with choices that passed validation. */
  submit: [values: LocalUserChoices];
  /** A preview track could not be created. */
  error: [error: Error];
}>();

defineSlots<{
  /** Replaces the camera-off placeholder. */
  placeholder?: () => unknown;
}>();

const {
  userChoices: initialUserChoices,
  saveAudioInputDeviceId,
  saveAudioInputEnabled,
  saveVideoInputDeviceId,
  saveVideoInputEnabled,
  saveUsername,
} = usePersistentUserChoices({
  defaults: props.defaults,
  preventSave: !props.persistUserChoices,
  preventLoad: !props.persistUserChoices,
});
const initial = initialUserChoices.value;

const audioEnabled = ref<boolean>(initial.audioEnabled);
const videoEnabled = ref<boolean>(initial.videoEnabled);
const audioDeviceId = ref<string>(initial.audioDeviceId);
const videoDeviceId = ref<string>(initial.videoDeviceId);
const username = ref<string>(initial.username);

watch(audioEnabled, saveAudioInputEnabled);
watch(videoEnabled, saveVideoInputEnabled);
watch(audioDeviceId, saveAudioInputDeviceId);
watch(videoDeviceId, saveVideoInputDeviceId);
watch(username, saveUsername);

// The previews open on the saved devices. A later choice switches the open track in place.
const { audioTrack, videoTrack } = usePreviewTracks({
  get audio() {
    return audioEnabled.value ? { deviceId: initial.audioDeviceId } : false;
  },
  get video() {
    return videoEnabled.value
      ? { deviceId: initial.videoDeviceId, processor: props.videoProcessor }
      : false;
  },
  onError: (error) => emit('error', error),
});

const video = useTemplateRef<HTMLVideoElement>('video');

watch(
  [videoTrack, video],
  ([track, element], _previous, onCleanup) => {
    if (!track || !element) return;
    void track.unmute();
    track.attach(element);
    onCleanup(() => track.detach(element));
  },
  { flush: 'post' },
);

const facingMode = computed<string>(() =>
  videoTrack.value ? facingModeFromLocalTrack(videoTrack.value).facingMode : 'undefined',
);

const userChoices = computed<LocalUserChoices>(() => ({
  username: username.value,
  videoEnabled: videoEnabled.value,
  videoDeviceId: videoDeviceId.value,
  audioEnabled: audioEnabled.value,
  audioDeviceId: audioDeviceId.value,
}));

const isValid = computed<boolean>(() =>
  props.validate ? props.validate(userChoices.value) : userChoices.value.username !== '',
);

function handleSubmit(): void {
  if (isValid.value) emit('submit', userChoices.value);
}

const styleAttrs = useStyleAttrs(props, () => ['lk-prejoin']);
</script>

<template>
  <div v-bind="styleAttrs">
    <div class="lk-video-container">
      <video
        v-if="videoTrack"
        ref="video"
        width="1280"
        height="720"
        muted
        playsinline
        :data-lk-facing-mode="facingMode"
      />
      <div v-if="!videoTrack || !videoEnabled" class="lk-camera-off-note">
        <slot name="placeholder">
          <ParticipantPlaceholder />
        </slot>
      </div>
    </div>
    <div class="lk-button-group-container">
      <div class="lk-button-group" data-lk-kind="audio">
        <TrackToggle
          :source="Track.Source.Microphone"
          :initial-state="audioEnabled"
          @change="(enabled: boolean) => (audioEnabled = enabled)"
        >
          {{ micLabel }}
        </TrackToggle>
        <div class="lk-button-group-menu">
          <MediaDeviceMenu
            kind="audioinput"
            aria-label="Choose a microphone"
            :initial-selection="audioDeviceId"
            :disabled="!audioTrack"
            :tracks="{ audioinput: audioTrack }"
            @active-device-change="(_kind, id) => (audioDeviceId = id)"
          />
        </div>
      </div>
      <div class="lk-button-group" data-lk-kind="video">
        <TrackToggle
          :source="Track.Source.Camera"
          :initial-state="videoEnabled"
          @change="(enabled: boolean) => (videoEnabled = enabled)"
        >
          {{ camLabel }}
        </TrackToggle>
        <div class="lk-button-group-menu">
          <MediaDeviceMenu
            kind="videoinput"
            aria-label="Choose a camera"
            :initial-selection="videoDeviceId"
            :disabled="!videoTrack"
            :tracks="{ videoinput: videoTrack }"
            @active-device-change="(_kind, id) => (videoDeviceId = id)"
          />
        </div>
      </div>
    </div>
    <form class="lk-username-container" @submit.prevent="handleSubmit">
      <input
        v-model="username"
        class="lk-form-control"
        name="username"
        type="text"
        autocomplete="off"
        :aria-label="userLabel"
        :placeholder="userLabel"
      />
      <button class="lk-button lk-join-button" type="submit" :disabled="!isValid">
        {{ joinLabel }}
      </button>
    </form>
    <template v-if="debug">
      <strong>User Choices:</strong>
      <ul class="lk-list lk-prejoin-debug">
        <li>Username: {{ userChoices.username }}</li>
        <li>Video Enabled: {{ userChoices.videoEnabled }}</li>
        <li>Audio Enabled: {{ userChoices.audioEnabled }}</li>
        <li>Video Device: {{ userChoices.videoDeviceId }}</li>
        <li>Audio Device: {{ userChoices.audioDeviceId }}</li>
      </ul>
    </template>
  </div>
</template>
