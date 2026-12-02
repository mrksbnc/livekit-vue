<script setup lang="ts">
	import type { ConnectionState, Room } from 'livekit-client';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useConnectionState } from '@/composables/useConnectionState';

	export type ConnectionStatusComponentProps = LkStyleProps & {
		/** The room whose state to show. Defaults to the room from the context. */
		room?: Room;
	};

	const props = defineProps<ConnectionStatusComponentProps>();

	defineSlots<{ default?: (props: { connectionState: ConnectionState }) => unknown }>();

	const { connectionState } = useConnectionState({ room: props.room });
	const styleAttrs = useStyleAttrs(props, () => ['lk-connection-status']);
</script>

<template>
	<div
		v-bind="styleAttrs"
		:data-lk-connection-state="connectionState"
	>
		<slot :connection-state="connectionState">{{ connectionState }}</slot>
	</div>
</template>
