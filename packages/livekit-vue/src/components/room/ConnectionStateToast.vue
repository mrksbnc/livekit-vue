<template>
	<Toast
		v-if="notification !== undefined"
		:size="size"
		:unstyled="unstyled"
		:class="{ 'lk-toast-connection-state': !unstyled }"
		:data-lk-connection-state="connectionState"
	>
		<SpinnerIcon v-if="notification.busy" />
		{{ notification.label }}
	</Toast>
</template>

<script setup lang="ts">
	import { ConnectionState, type Room } from 'livekit-client';
	import { computed } from 'vue';

	import SpinnerIcon from '#/components/icons/SpinnerIcon.vue';
	import type { LkStyleProps } from '#/components/style.ts';
	import { useConnectionState } from '#/composables/useConnectionState.ts';
	import { useMessages } from '#/context/messages.context.ts';

	import Toast from './Toast.vue';

	export interface ConnectionStateToastProps extends LkStyleProps {
		room?: Room;
	}

	const props = defineProps<ConnectionStateToastProps>();

	const { connectionState } = useConnectionState({ room: props.room });
	const { t } = useMessages();

	const notification = computed<{ label: string; busy: boolean } | undefined>(() => {
		switch (connectionState.value) {
			case ConnectionState.Reconnecting:
			case ConnectionState.SignalReconnecting:
				return { label: t('connection.reconnecting'), busy: true };
			case ConnectionState.Connecting:
				return { label: t('connection.connecting'), busy: true };
			case ConnectionState.Disconnected:
				return { label: t('connection.disconnected'), busy: false };
			default:
				return undefined;
		}
	});
</script>
