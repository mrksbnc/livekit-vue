<template>
	<div v-bind="styleAttrs">
		<LayoutContextProvider
			v-if="web"
			:value="layoutContext"
			@widget-change="(state) => (widgetState = state)"
		>
			<div class="lk-video-conference-inner">
				<RoomHeader
					v-if="roomHeader"
					:call-duration="callDuration"
					:call-started-at="callStartedAt"
				>
					<template
						v-if="slots['room-header'] !== undefined"
						#default
					>
						<slot name="room-header" />
					</template>
				</RoomHeader>
				<div
					v-if="focusTrack === undefined"
					class="lk-grid-layout-wrapper"
				>
					<GridLayout
						v-model:page="gridPage"
						:tracks="tracks"
						:max-tiles-per-page="maxTilesPerPage"
						:custom-sort-function="sortTracks"
					/>
				</div>
				<div
					v-else
					class="lk-focus-layout-wrapper"
				>
					<FocusLayoutContainer>
						<CarouselLayout
							:tracks="carouselTracks"
							:custom-sort-function="sortTracks"
						/>
						<FocusLayout :track-ref="focusTrack" />
					</FocusLayoutContainer>
				</div>
				<ControlBar
					:controls="{ chat: true, raiseHand: raiseHandButton, settings: settingsButton }"
					@device-error="(payload) => emits('deviceError', payload)"
					@raise-hand-error="(error) => emits('raiseHandError', error)"
				>
					<template
						v-if="slots['microphone-menu'] !== undefined"
						#microphone-menu="menu"
					>
						<slot
							name="microphone-menu"
							v-bind="menu"
						/>
					</template>
					<template
						v-if="slots['camera-menu'] !== undefined"
						#camera-menu="menu"
					>
						<slot
							name="camera-menu"
							v-bind="menu"
						/>
					</template>
					<slot name="controls" />
				</ControlBar>
				<SettingsMenu
					v-if="settingsButton"
					@error="(error) => emits('deviceError', { source: Track.Source.Camera, error })"
				>
					<template
						v-if="slots.settings !== undefined"
						#default
					>
						<slot name="settings" />
					</template>
				</SettingsMenu>
			</div>
			<Chat
				:data-lk-open="widgetState.showChat"
				:message-formatter="chatMessageFormatter"
				:message-encoder="chatMessageEncoder"
				:message-decoder="chatMessageDecoder"
				:external-messages="chatExternalMessages"
				:send-to-room="chatSendToRoom"
				@send="(message) => emits('chatSend', message)"
			/>
		</LayoutContextProvider>
		<RoomAudioRenderer />
		<ParticipantNotices
			v-show="participantNotices"
			@notice="(notice) => emits('participantNotice', notice)"
		/>
		<ConnectionStateToast />
	</div>
</template>

<script setup lang="ts">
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

	import type { MessageFormatter } from '#/components/chat/chat.utils.ts';
	import CarouselLayout from '#/components/layout/CarouselLayout.vue';
	import FocusLayout from '#/components/layout/FocusLayout.vue';
	import FocusLayoutContainer from '#/components/layout/FocusLayoutContainer.vue';
	import GridLayout from '#/components/layout/GridLayout.vue';
	import LayoutContextProvider from '#/components/layout/LayoutContextProvider.vue';
	import ConnectionStateToast from '#/components/room/ConnectionStateToast.vue';
	import ParticipantNotices from '#/components/room/ParticipantNotices.vue';
	import RoomAudioRenderer from '#/components/room/RoomAudioRenderer.vue';
	import RoomHeader from '#/components/room/RoomHeader.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import type { ExternalChatMessage } from '#/composables/useChat.ts';
	import type { ParticipantNotice } from '#/composables/useParticipantNotices.ts';
	import { usePinnedTracks } from '#/composables/usePinnedTracks.ts';
	import { useRaisedHands, type RaisedHand } from '#/composables/useRaisedHands.ts';
	import { useTracks } from '#/composables/useTracks.ts';
	import { createLayoutContext } from '#/context/layout.context.ts';
	import { useRoomContext } from '#/context/room.context.ts';
	import { useChime } from '#/internal/index.ts';

	import Chat from './Chat.vue';
	import ControlBar, {
		type CameraMenuSlotProps,
		type MicrophoneMenuSlotProps,
	} from './ControlBar.vue';
	import SettingsMenu from './SettingsMenu.vue';

	export interface VideoConferenceProps extends LkStyleProps {
		chatMessageFormatter?: MessageFormatter;
		chatMessageEncoder?: MessageEncoder;
		chatMessageDecoder?: MessageDecoder;
		/** Messages from outside the room for the chat, such as a Slack channel. */
		chatExternalMessages?: readonly ExternalChatMessage[];
		/** Sends chat messages to the room. With `false` the chat only emits `chat-send`. */
		chatSendToRoom?: boolean;
		/** Shows a notice when someone joins or leaves. */
		participantNotices?: boolean;
		/** Shows the name of the room and how many people are in the call above the stage. */
		roomHeader?: boolean;
		/** Shows how long the call lasts in the room header. */
		callDuration?: boolean;
		/** When the call started, as a date or in milliseconds. Default: the time you joined. */
		callStartedAt?: Date | number;
		/** Shows the raise hand button in the control bar. Needs `canUpdateOwnMetadata` in the token. */
		raiseHandButton?: boolean;
		/** Plays a short sound when someone raises a hand. It is silent while the audio is muted. */
		raisedHandSound?: boolean;
		/** Shows the settings button in the control bar. */
		settingsButton?: boolean;
		/** The most tiles on a page of the grid. A page shows fewer when they would be flat or tiny. Default: 9. */
		maxTilesPerPage?: number;
	}

	const props = withDefaults(defineProps<VideoConferenceProps>(), {
		chatMessageFormatter: undefined,
		chatMessageEncoder: undefined,
		chatMessageDecoder: undefined,
		chatExternalMessages: undefined,
		chatSendToRoom: true,
		participantNotices: true,
		roomHeader: true,
		callDuration: true,
		callStartedAt: undefined,
		raiseHandButton: true,
		raisedHandSound: false,
		settingsButton: true,
		maxTilesPerPage: undefined,
	});

	const emits = defineEmits<{
		/** Someone joined or left. It fires also when `participantNotices` is `false`. */
		participantNotice: [notice: ParticipantNotice];
		/** You sent a chat message. */
		chatSend: [message: string];
		/** A microphone, a camera or a screen share did not start, or the camera did not restart. */
		deviceError: [payload: { source: Track.Source; error: unknown }];
		/** Someone raised a hand. */
		handRaised: [hand: RaisedHand];
		/** The server did not accept the change of the raised hand, or did not answer. */
		raiseHandError: [error: unknown];
	}>();

	const slots = defineSlots<{
		/** The content of the settings. Default: the video quality. */
		settings?: () => unknown;
		controls?: () => unknown;
		/** Items at the end of the room header. */
		'room-header'?: () => unknown;
		'microphone-menu'?: (props: MicrophoneMenuSlotProps) => unknown;
		'camera-menu'?: (props: CameraMenuSlotProps) => unknown;
	}>();

	const web = isWeb();

	const { trackReferences: tracks } = useTracks(
		[
			{ source: Track.Source.Camera, withPlaceholder: true },
			{ source: Track.Source.ScreenShare, withPlaceholder: false },
		],
		{ updateOnlyOn: [RoomEvent.ActiveSpeakersChanged], onlySubscribed: false },
	);
	const room = useRoomContext();
	const { play } = useChime(() => room.value);
	const { sortTracks } = useRaisedHands({
		onRaise: (hand) => {
			emits('handRaised', hand);

			if (props.raisedHandSound) {
				play();
			}
		},
	});
	const layoutContext = createLayoutContext();
	const { pinnedTracks } = usePinnedTracks({ context: layoutContext });
	const styleAttrs = useStyleAttrs(props, () => ['lk-video-conference']);

	const widgetState = ref<WidgetState>({ showChat: false, unreadMessages: 0, showSettings: false });
	/** Kept here, because the grid unmounts while a track has the focus. */
	const gridPage = ref<number>(1);
	const lastAutoFocusedScreenShare = shallowRef<TrackReference | null>(null);

	const focusTrack = computed<TrackReferenceOrPlaceholder | undefined>(() => {
		return pinnedTracks.value[0];
	});

	const carouselTracks = computed<TrackReferenceOrPlaceholder[]>(() => {
		return tracks.value.filter((track) => !isEqualTrackRef(track, focusTrack.value));
	});

	const screenShareTracks = computed<TrackReference[]>(() => {
		return tracks.value
			.filter(isTrackReference)
			.filter((track) => track.publication.source === Track.Source.ScreenShare);
	});

	function followScreenShare(): void {
		const shares = screenShareTracks.value;
		const firstShare = shares[0];
		const { pin } = layoutContext;

		if (
			firstShare !== undefined &&
			shares.some((track) => track.publication.isSubscribed) &&
			lastAutoFocusedScreenShare.value === null
		) {
			pin.dispatch({ msg: 'set_pin', trackReference: firstShare });
			lastAutoFocusedScreenShare.value = firstShare;
		} else if (
			lastAutoFocusedScreenShare.value !== null &&
			!shares.some(
				(track) =>
					track.publication.trackSid === lastAutoFocusedScreenShare.value?.publication.trackSid,
			)
		) {
			pin.dispatch({ msg: 'clear_pin' });
			lastAutoFocusedScreenShare.value = null;
		}
	}

	function followFocusTrack(): void {
		const focus = focusTrack.value;

		if (focus === undefined) {
			return;
		}

		const { pin } = layoutContext;
		const updated = tracks.value.find(
			(track) =>
				track.participant.identity === focus.participant.identity && track.source === focus.source,
		);

		if (updated === undefined) {
			pin.dispatch({ msg: 'clear_pin' });
		} else if (!isTrackReference(focus) && updated !== focus && isTrackReference(updated)) {
			pin.dispatch({ msg: 'set_pin', trackReference: updated });
		}
	}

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
			followScreenShare();
			followFocusTrack();
		},
		{ immediate: true },
	);
</script>
