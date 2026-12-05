<template>
	<div
		v-bind="{ ...styleAttrs, ...attributes }"
		@click="onClick"
	>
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
						<ParticipantAvatar />
					</div>
					<RaisedHandIndicator v-if="trackReference.source === Track.Source.Camera" />
					<div class="lk-participant-metadata">
						<div class="lk-participant-metadata-item">
							<template v-if="trackReference.source === Track.Source.Camera">
								<LockLockedIcon
									v-if="isEncrypted"
									class="lk-participant-encrypted"
								/>
								<TrackMutedIndicator
									:track-ref="microphoneRef"
									show="muted"
								/>
								<ParticipantName />
							</template>
							<template v-else>
								<ScreenShareIcon class="lk-participant-screen-share" />
								<ParticipantName>
									<template #before>{{ screenShareText[0] }}</template>
									<template #default>{{ screenShareText[1] }}</template>
								</ParticipantName>
							</template>
						</div>
						<ConnectionQualityIndicator class="lk-participant-metadata-item" />
					</div>
				</slot>
				<FocusToggle
					v-if="layoutContext !== undefined"
					:track-ref="trackReference"
				/>
			</ParticipantContextProvider>
		</TrackRefContextProvider>
	</div>
</template>

<script setup lang="ts">
	import {
		isTrackReference,
		isTrackReferencePinned,
		type ParticipantClickEvent,
		type TrackReferenceOrPlaceholder,
	} from '@livekit/components-core';
	import { Track } from 'livekit-client';
	import { computed } from 'vue';

	import ParticipantContextProvider from '#/components/context/ParticipantContextProvider.vue';
	import TrackRefContextProvider from '#/components/context/TrackRefContextProvider.vue';
	import FocusToggle from '#/components/controls/FocusToggle.vue';
	import LockLockedIcon from '#/components/icons/LockLockedIcon.vue';
	import ScreenShareIcon from '#/components/icons/ScreenShareIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useIsEncrypted } from '#/composables/useIsEncrypted.ts';
	import { useParticipantTile } from '#/composables/useParticipantTile.ts';
	import { useMaybeFeatureContext } from '#/context/feature.context.ts';
	import { useMaybeLayoutContext } from '#/context/layout.context.ts';
	import { useMessages } from '#/context/messages.context.ts';
	import { useMaybeTrackRefContext } from '#/context/track-reference.context.ts';

	import AudioTrack from './AudioTrack.vue';
	import ConnectionQualityIndicator from './ConnectionQualityIndicator.vue';
	import ParticipantAvatar from './ParticipantAvatar.vue';
	import ParticipantName from './ParticipantName.vue';
	import RaisedHandIndicator from './RaisedHandIndicator.vue';
	import TrackMutedIndicator from './TrackMutedIndicator.vue';
	import VideoTrack from './VideoTrack.vue';

	export interface ParticipantTileProps extends LkStyleProps {
		trackRef?: TrackReferenceOrPlaceholder;
		disableSpeakingIndicator?: boolean;
	}

	const props = withDefaults(defineProps<ParticipantTileProps>(), {
		trackRef: undefined,
		disableSpeakingIndicator: undefined,
	});

	const emits = defineEmits<{ participantClick: [event: ParticipantClickEvent] }>();

	defineSlots<{
		default?: (props: { trackRef: TrackReferenceOrPlaceholder }) => unknown;
	}>();

	const contextTrackRef = useMaybeTrackRefContext();
	const layoutContext = useMaybeLayoutContext();
	const featureContext = useMaybeFeatureContext();
	const styleAttrs = useStyleAttrs(props, () => ['lk-participant-tile']);
	const { parts } = useMessages();

	// The name of the participant has an element of its own, with the text around it.
	const screenShareText = computed<[before: string, after: string]>(() => {
		return parts('participant.screenShare', 'name');
	});

	const trackReference = computed<TrackReferenceOrPlaceholder>(() => {
		const trackRef = props.trackRef ?? contextTrackRef?.value;

		if (trackRef === undefined) {
			throw new Error('ParticipantTile needs a trackRef prop or a track reference context.');
		}

		return trackRef;
	});

	const autoSubscription = computed<boolean>(() => {
		return featureContext?.value.autoSubscription ?? false;
	});

	const media = computed<'video' | 'audio' | undefined>(() => {
		const trackRef = trackReference.value;

		if (!isTrackReference(trackRef)) {
			return undefined;
		}

		const isVideo =
			trackRef.publication?.kind === 'video' ||
			trackRef.source === Track.Source.Camera ||
			trackRef.source === Track.Source.ScreenShare;

		return isVideo ? 'video' : 'audio';
	});

	const microphoneRef = computed<TrackReferenceOrPlaceholder>(() => {
		return {
			participant: trackReference.value.participant,
			source: Track.Source.Microphone,
		};
	});

	const { attributes, onClick } = useParticipantTile({
		get trackRef() {
			return trackReference.value;
		},
		get disableSpeakingIndicator() {
			return props.disableSpeakingIndicator;
		},
		onParticipantClick: (event) => emits('participantClick', event),
	});
	const { isEncrypted } = useIsEncrypted({
		get participant() {
			return trackReference.value.participant;
		},
	});

	function handleSubscribe(subscribed: boolean): void {
		const pin = layoutContext?.value?.pin;

		if (
			!subscribed &&
			pin !== undefined &&
			isTrackReferencePinned(trackReference.value, pin.state.value)
		) {
			pin.dispatch({ msg: 'clear_pin' });
		}
	}
</script>
