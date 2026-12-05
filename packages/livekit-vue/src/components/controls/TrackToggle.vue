<template>
	<button
		type="button"
		v-bind="{ ...styleAttrs, ...attributes }"
		:disabled="disabled"
		@click="onClick"
	>
		<component
			:is="getSourceIcon(source, enabled)"
			v-if="showIcon"
		/>
		<slot
			:enabled="enabled"
			:pending="pending"
		/>
	</button>
</template>

<script setup lang="ts">
	import type { CaptureOptionsBySource, ToggleSource } from '@livekit/components-core';
	import type { TrackPublishOptions } from 'livekit-client';
	import { watch } from 'vue';

	import { getSourceIcon } from '#/components/icons/utils.ts';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useTrackToggle } from '#/composables/useTrackToggle.ts';

	export interface TrackToggleProps extends LkStyleProps {
		source: ToggleSource;
		showIcon?: boolean;
		initialState?: boolean;
		captureOptions?: CaptureOptionsBySource<ToggleSource>;
		publishOptions?: TrackPublishOptions;
	}

	const props = withDefaults(defineProps<TrackToggleProps>(), {
		showIcon: true,
		initialState: undefined,
		captureOptions: undefined,
		publishOptions: undefined,
	});

	const enabledModel = defineModel<boolean | undefined>('enabled', { default: undefined });

	const emits = defineEmits<{
		change: [enabled: boolean, isUserInitiated: boolean];
		deviceError: [error: unknown];
	}>();

	defineSlots<{ default?: (props: { enabled: boolean; pending: boolean }) => unknown }>();

	const { enabled, pending, attributes, disabled, onClick, toggle } = useTrackToggle({
		source: props.source,
		initialState: props.initialState ?? enabledModel.value,
		get captureOptions() {
			return props.captureOptions;
		},
		get publishOptions() {
			return props.publishOptions;
		},
		onChange: (value, isUserInitiated) => {
			enabledModel.value = value;
			emits('change', value, isUserInitiated);
		},
		onDeviceError: (error) => emits('deviceError', error),
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-track-toggle']);

	watch(enabledModel, (value) => {
		if (value !== undefined && value !== enabled.value) {
			toggle?.(value)?.catch((error: unknown) => emits('deviceError', error));
		}
	});
</script>
