<template>
	<button
		type="button"
		v-bind="{ ...styleAttrs, ...attributes }"
		:aria-pressed="inFocus"
		:aria-label="label"
		:title="label"
		@click="onClick"
	>
		<slot :in-focus="inFocus">
			<UnpinIcon v-if="inFocus" />
			<PinIcon v-else />
		</slot>
	</button>
</template>

<script setup lang="ts">
	import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
	import { computed } from 'vue';

	import PinIcon from '#/components/icons/PinIcon.vue';
	import UnpinIcon from '#/components/icons/UnpinIcon.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useFocusToggle } from '#/composables/useFocusToggle.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface FocusToggleComponentProps extends LkStyleProps {
		trackRef?: TrackReferenceOrPlaceholder;
	}

	const props = defineProps<FocusToggleComponentProps>();

	defineSlots<{ default?: (props: { inFocus: boolean }) => unknown }>();

	const { inFocus, attributes, onClick } = useFocusToggle({
		get trackRef() {
			return props.trackRef;
		},
	});

	const { t } = useMessages();

	const label = computed<string>(() => {
		return inFocus.value ? t('control.unpin') : t('control.pin');
	});

	const styleAttrs = useStyleAttrs(props, () => [
		'lk-button',
		'lk-button--icon',
		'lk-focus-toggle',
	]);
</script>
