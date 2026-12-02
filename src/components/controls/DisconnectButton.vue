<script setup lang="ts">
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useDisconnectButton } from '@/composables/useDisconnectButton';

	export type DisconnectButtonProps = LkStyleProps & {
		/** Stops the local tracks when leaving. Defaults to true. */
		stopTracks?: boolean;
	};

	const props = withDefaults(defineProps<DisconnectButtonProps>(), { stopTracks: true });

	defineSlots<{ default?: () => unknown }>();

	const { disabled, onClick } = useDisconnectButton({
		get stopTracks() {
			return props.stopTracks;
		},
	});
	const styleAttrs = useStyleAttrs(props, () => [
		'lk-button',
		'lk-button--danger',
		'lk-disconnect-button',
	]);
</script>

<template>
	<button
		type="button"
		v-bind="styleAttrs"
		:disabled="disabled"
		@click="onClick"
	>
		<slot />
	</button>
</template>
