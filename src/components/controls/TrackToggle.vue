<script setup lang="ts">
	import type { CaptureOptionsBySource, ToggleSource } from '@livekit/components-core';
	import type { TrackPublishOptions } from 'livekit-client';
	import { watch } from 'vue';

	import { getSourceIcon } from '@/components/icons/utils';
	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useTrackToggle } from '@/composables/useTrackToggle';

	export type TrackToggleProps = LkStyleProps & {
		/** The track the button turns on and off. */
		source: ToggleSource;
		/** Renders the source icon before the slot. Defaults to true. */
		showIcon?: boolean;
		/** Turns the track on or off when the button mounts. */
		initialState?: boolean;
		captureOptions?: CaptureOptionsBySource<ToggleSource>;
		publishOptions?: TrackPublishOptions;
	};

	const props = withDefaults(defineProps<TrackToggleProps>(), {
		showIcon: true,
		initialState: undefined,
		captureOptions: undefined,
		publishOptions: undefined,
	});

	/** Whether the track is on. Bind it with `v-model:enabled` to turn the track on from outside. */
	// The explicit undefined default stops Vue from casting an absent boolean to false.
	const enabledModel = defineModel<boolean | undefined>('enabled', { default: undefined });

	const emit = defineEmits<{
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
			emit('change', value, isUserInitiated);
		},
		onDeviceError: (error) => emit('deviceError', error),
	});

	watch(enabledModel, (value) => {
		if (value !== undefined && value !== enabled.value) {
			toggle?.(value)?.catch((error: unknown) => emit('deviceError', error));
		}
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-track-toggle']);
</script>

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
