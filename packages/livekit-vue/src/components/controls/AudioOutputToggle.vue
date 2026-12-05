<template>
	<button
		type="button"
		v-bind="styleAttrs"
		:aria-pressed="enabled"
		:data-lk-enabled="enabled"
		@click="toggle"
	>
		<component
			:is="enabled ? SpeakerIcon : SpeakerDisabledIcon"
			v-if="showIcon"
		/>
		<slot :enabled="enabled" />
	</button>
</template>

<script setup lang="ts">
	import { watch } from 'vue';

	import SpeakerDisabledIcon from '#/components/icons/SpeakerDisabledIcon.vue';
	import SpeakerIcon from '#/components/icons/SpeakerIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useAudioOutput } from '#/composables/useAudioOutput.ts';

	export interface AudioOutputToggleProps extends LkStyleProps {
		showIcon?: boolean;
	}

	const props = withDefaults(defineProps<AudioOutputToggleProps>(), {
		showIcon: true,
	});

	const enabledModel = defineModel<boolean | undefined>('enabled', { default: undefined });

	const emits = defineEmits<{ change: [enabled: boolean] }>();

	defineSlots<{ default?: (props: { enabled: boolean }) => unknown }>();

	const { enabled, setEnabled, toggle } = useAudioOutput();
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-audio-output-toggle']);

	if (enabledModel.value !== undefined) {
		setEnabled(enabledModel.value);
	}

	watch(enabled, (value) => {
		enabledModel.value = value;
		emits('change', value);
	});

	watch(enabledModel, (value) => {
		if (value !== undefined && value !== enabled.value) {
			setEnabled(value);
		}
	});
</script>
