<template>
	<ul
		v-bind="styleAttrs"
		:aria-label="isSend ? t('quality.send') : t('quality.receive')"
	>
		<li
			v-if="disabled && isSend"
			class="lk-video-quality-note"
		>
			{{ t('quality.sendDisabled') }}
		</li>
		<li
			v-for="option in options"
			:key="option.value"
			:data-lk-active="option.value === activeValue"
		>
			<slot
				:value="option.value"
				:label="option.label"
				:hint="option.hint"
				:active="option.value === activeValue"
				:disabled="disabled"
				:select="option.select"
			>
				<button
					type="button"
					class="lk-button"
					:disabled="disabled"
					:aria-current="option.value === activeValue ? 'true' : undefined"
					@click="option.select()"
				>
					<span class="lk-video-quality-label">{{ option.label }}</span>
					<span class="lk-video-quality-hint">{{ option.hint }}</span>
				</button>
			</slot>
		</li>
	</ul>
</template>

<script setup lang="ts">
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import {
		RECEIVE_QUALITY,
		SEND_RESOLUTION,
		VIDEO_QUALITY_KIND,
		type ReceiveQuality,
		type SendResolution,
		type VideoQualityKind,
	} from '#/composables/useVideoQuality.ts';
	import { useMessages } from '#/context/messages.context.ts';

	interface VideoQualityListProps extends LkStyleProps {
		kind: VideoQualityKind;
		receive?: ReceiveQuality;
		send?: SendResolution;
		disabled?: boolean;
	}

	interface VideoQualityItem {
		readonly value: ReceiveQuality | SendResolution;
		readonly label: string;
		/** What the choice means for the user, in a few words. */
		readonly hint: string;
		readonly select: () => void;
	}

	// `high` has no item, because it is the same as `auto`.
	const RECEIVE_OPTIONS = [
		{ value: RECEIVE_QUALITY.AUTO, label: 'quality.auto', hint: 'quality.autoHint' },
		{ value: RECEIVE_QUALITY.MEDIUM, label: 'quality.medium', hint: 'quality.mediumHint' },
		{ value: RECEIVE_QUALITY.LOW, label: 'quality.low', hint: 'quality.lowHint' },
	] as const;

	const SEND_OPTIONS = [
		{ value: SEND_RESOLUTION.AUTO, label: 'quality.auto', hint: 'quality.autoHint' },
		{ value: SEND_RESOLUTION.FULL_HD, label: 'quality.fullHd', hint: 'quality.fullHdHint' },
		{ value: SEND_RESOLUTION.HD, label: 'quality.hd', hint: 'quality.hdHint' },
		{ value: SEND_RESOLUTION.SD, label: 'quality.sd', hint: 'quality.sdHint' },
	] as const;

	const props = withDefaults(defineProps<VideoQualityListProps>(), {
		receive: 'auto',
		send: 'auto',
	});

	// The active item emits too, so that a failed choice can be tried again.
	const emits = defineEmits<{
		'update:receive': [quality: ReceiveQuality];
		'update:send': [resolution: SendResolution];
	}>();

	defineSlots<{
		default?: (props: {
			value: ReceiveQuality | SendResolution;
			label: string;
			hint: string;
			active: boolean;
			disabled: boolean;
			select: () => void;
		}) => unknown;
	}>();

	const styleAttrs = useStyleAttrs(props, () => [
		'lk-list',
		'lk-media-device-select',
		'lk-video-quality-select',
	]);

	const { t } = useMessages();

	const isSend = computed<boolean>(() => props.kind === VIDEO_QUALITY_KIND.SEND);

	const options = computed<readonly VideoQualityItem[]>(() => {
		return isSend.value
			? SEND_OPTIONS.map(({ value, label, hint }) => ({
					value,
					label: t(label),
					hint: t(hint),
					select: () => {
						emits('update:send', value);
					},
				}))
			: RECEIVE_OPTIONS.map(({ value, label, hint }) => ({
					value,
					label: t(label),
					hint: t(hint),
					select: () => {
						emits('update:receive', value);
					},
				}));
	});

	const activeValue = computed<ReceiveQuality | SendResolution>(() => {
		if (isSend.value) {
			return props.send;
		}

		return props.receive === RECEIVE_QUALITY.HIGH ? RECEIVE_QUALITY.AUTO : props.receive;
	});
</script>
