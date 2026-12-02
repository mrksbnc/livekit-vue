<template>
	<div v-bind="styleAttrs">
		<LayoutContextProvider @widget-change="(state) => (widgetState = state)">
			<div class="lk-audio-conference-inner">
				<RoomHeader v-if="roomHeader">
					<template
						v-if="slots['room-header'] !== undefined"
						#default
					>
						<slot name="room-header" />
					</template>
				</RoomHeader>
				<div class="lk-audio-conference-stage">
					<TrackLoop :tracks="audioTracks">
						<ParticipantAudioTile />
					</TrackLoop>
				</div>
				<ControlBar :controls="{ microphone: true, camera: false, screenShare: false, chat: true }">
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

	import type { MessageFormatter } from '@/components/chat/chat.utils';
	import LayoutContextProvider from '@/components/layout/LayoutContextProvider.vue';
	import ParticipantAudioTile from '@/components/participant/ParticipantAudioTile.vue';
	import ConnectionStateToast from '@/components/room/ConnectionStateToast.vue';
	import ParticipantNotices from '@/components/room/ParticipantNotices.vue';
	import RoomHeader from '@/components/room/RoomHeader.vue';
	import TrackLoop from '@/components/room/TrackLoop.vue';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import type { ParticipantNotice } from '@/composables/useParticipantNotices';
	import { useTracks } from '@/composables/useTracks';

	import Chat from './Chat.vue';
	import ControlBar, { type MicrophoneMenuSlotProps } from './ControlBar.vue';

	export interface AudioConferenceProps extends LkStyleProps {
		chatMessageFormatter?: MessageFormatter;
		chatMessageEncoder?: MessageEncoder;
		chatMessageDecoder?: MessageDecoder;
		/** Shows a notice when someone joins or leaves. */
		participantNotices?: boolean;
		/** Shows the name of the room and how many people are in the call above the stage. */
		roomHeader?: boolean;
	}

	const props = withDefaults(defineProps<AudioConferenceProps>(), {
		chatMessageFormatter: undefined,
		chatMessageEncoder: undefined,
		chatMessageDecoder: undefined,
		participantNotices: true,
		roomHeader: true,
	});

	const emits = defineEmits<{
		/** Someone joined or left. It fires also when `participantNotices` is `false`. */
		participantNotice: [notice: ParticipantNotice];
	}>();

	const slots = defineSlots<{
		controls?: () => unknown;
		/** Items at the end of the room header. */
		'room-header'?: () => unknown;
		'microphone-menu'?: (props: MicrophoneMenuSlotProps) => unknown;
	}>();

	const { trackReferences: audioTracks } = useTracks([Track.Source.Microphone]);
	const styleAttrs = useStyleAttrs(props, () => ['lk-audio-conference']);

	const widgetState = ref<WidgetState>({ showChat: false, unreadMessages: 0 });
</script>
