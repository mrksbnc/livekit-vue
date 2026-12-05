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

<script setup lang="ts">
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useDisconnectButton } from '#/composables/useDisconnectButton.ts';

	export interface DisconnectButtonProps extends LkStyleProps {
		stopTracks?: boolean;
	}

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
