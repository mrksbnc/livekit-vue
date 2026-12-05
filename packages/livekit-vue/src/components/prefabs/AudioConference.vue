<template>
	<div v-bind="styleAttrs">
		<LayoutContextProvider @widget-change="(state) => (widgetState = state)">
			<div class="lk-audio-conference-inner">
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
					class="lk-audio-conference-stage"
					tabindex="0"
				>
					<TrackLoop :tracks="audioTracks">
						<ParticipantAudioTile />
					</TrackLoop>
				</div>
				<ControlBar
					:controls="{
						microphone: true,
						camera: false,
						screenShare: false,
						chat: true,
						raiseHand: raiseHandButton,
					}"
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
					<slot name="controls" />
				</ControlBar>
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
		<ParticipantNotices
			v-show="participantNotices"
			@notice="(notice) => emits('participantNotice', notice)"
		/>
		<ConnectionStateToast />
	</div>
</template>

<script setup lang="ts">
	import type { MessageDecoder, MessageEncoder, WidgetState } from '@livekit/components-core';
	import { Track } from 'livekit-client';
	import { ref } from 'vue';

	import type { MessageFormatter } from '#/components/chat/chat.utils.ts';
	import LayoutContextProvider from '#/components/layout/LayoutContextProvider.vue';
	import ParticipantAudioTile from '#/components/participant/ParticipantAudioTile.vue';
	import ConnectionStateToast from '#/components/room/ConnectionStateToast.vue';
	import ParticipantNotices from '#/components/room/ParticipantNotices.vue';
	import RoomHeader from '#/components/room/RoomHeader.vue';
	import TrackLoop from '#/components/room/TrackLoop.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import type { ExternalChatMessage } from '#/composables/useChat.ts';
	import type { ParticipantNotice } from '#/composables/useParticipantNotices.ts';
	import { useRaisedHands, type RaisedHand } from '#/composables/useRaisedHands.ts';
	import { useTracks } from '#/composables/useTracks.ts';
	import { useRoomContext } from '#/context/room.context.ts';
	import { useChime } from '#/internal/index.ts';

	import Chat from './Chat.vue';
	import ControlBar, { type MicrophoneMenuSlotProps } from './ControlBar.vue';

	export interface AudioConferenceProps extends LkStyleProps {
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
	}

	const props = withDefaults(defineProps<AudioConferenceProps>(), {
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
	});

	const emits = defineEmits<{
		/** Someone joined or left. It fires also when `participantNotices` is `false`. */
		participantNotice: [notice: ParticipantNotice];
		/** You sent a chat message. */
		chatSend: [message: string];
		/** Someone raised a hand. */
		handRaised: [hand: RaisedHand];
		/** The server did not accept the change of the raised hand, or did not answer. */
		raiseHandError: [error: unknown];
	}>();

	const slots = defineSlots<{
		controls?: () => unknown;
		/** Items at the end of the room header. */
		'room-header'?: () => unknown;
		'microphone-menu'?: (props: MicrophoneMenuSlotProps) => unknown;
	}>();

	const { trackReferences: audioTracks } = useTracks([Track.Source.Microphone]);
	const room = useRoomContext();
	const { play } = useChime(() => room.value);
	useRaisedHands({
		onRaise: (hand) => {
			emits('handRaised', hand);

			if (props.raisedHandSound) {
				play();
			}
		},
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-audio-conference']);

	const widgetState = ref<WidgetState>({ showChat: false, unreadMessages: 0 });
</script>
