<template>
	<button
		ref="button"
		type="button"
		v-bind="$attrs"
		class="lk-button"
		:aria-expanded="open"
		@click="open = !open"
	>
		<GearIcon />
	</button>
	<div
		ref="menu"
		class="lk-device-menu"
		:data-lk-open="open"
		:style="{ visibility: open ? 'visible' : 'hidden' }"
	>
		<div class="lk-device-menu-heading">{{ t('quality.receive') }}</div>
		<VideoQualityList
			v-model:receive="receive"
			:kind="VIDEO_QUALITY_KIND.RECEIVE"
		/>
		<div class="lk-device-menu-heading">{{ t('quality.send') }}</div>
		<VideoQualityList
			v-model:send="send"
			:kind="VIDEO_QUALITY_KIND.SEND"
		/>
	</div>
</template>

<script setup lang="ts">
	import { ref, useTemplateRef } from 'vue';

	import VideoQualityList from '#/components/controls/VideoQualityList.vue';
	import GearIcon from '#/components/icons/GearIcon.vue';
	import {
		VIDEO_QUALITY_KIND,
		type ReceiveQuality,
		type SendResolution,
	} from '#/composables/useVideoQuality.ts';
	import { useMessages } from '#/context/messages.context.ts';
	import { useMenu } from '#/internal/index.ts';

	const receive = defineModel<ReceiveQuality>('receive', { required: true });
	const send = defineModel<SendResolution>('send', { required: true });

	defineOptions({ inheritAttrs: false });

	const open = ref<boolean>(false);
	const { t } = useMessages();
	const button = useTemplateRef<HTMLButtonElement>('button');
	const menu = useTemplateRef<HTMLDivElement>('menu');

	// The button is in a corner of the preview, and the menu stays over the preview.
	useMenu({ button, menu, open, align: 'end' });
</script>
