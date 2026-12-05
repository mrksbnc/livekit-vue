<template>
	<div
		ref="menu"
		class="lk-settings-menu-modal"
		role="dialog"
		:aria-label="t('settings.title')"
		tabindex="-1"
		:style="{ display: open ? 'block' : 'none' }"
		@keydown.esc="close"
	>
		<slot>
			<div class="lk-device-menu-heading">{{ t('quality.receive') }}</div>
			<VideoQualitySelect />
			<div class="lk-device-menu-heading">{{ t('quality.send') }}</div>
			<VideoQualitySelect
				:kind="VIDEO_QUALITY_KIND.SEND"
				@error="(error) => emits('error', error)"
			/>
		</slot>
	</div>
</template>

<script setup lang="ts">
	import { wasClickOutside } from '@livekit/components-core';
	import { useEventListener } from '@vueuse/core';
	import { computed, useTemplateRef, watch } from 'vue';

	import VideoQualitySelect from '#/components/controls/VideoQualitySelect.vue';
	import { VIDEO_QUALITY_KIND } from '#/composables/useVideoQuality.ts';
	import { useEnsureLayoutContext } from '#/context/layout.context.ts';
	import { useMessages } from '#/context/messages.context.ts';

	const emits = defineEmits<{ error: [error: Error] }>();

	defineSlots<{ default?: () => unknown }>();

	const layoutContext = useEnsureLayoutContext();
	const { t } = useMessages();
	const menu = useTemplateRef<HTMLDivElement>('menu');

	let wasOpen = false;
	let opener: Element | null = null;

	const open = computed<boolean>(() => {
		return layoutContext.value.widget.state.value.showSettings === true;
	});

	function close(): void {
		layoutContext.value.widget.dispatch({ msg: 'toggle_settings' });
	}

	function currentDocument(): Document | undefined {
		return typeof document === 'undefined' ? undefined : document;
	}

	// A click on a button that opens or closes the menu must not toggle it twice, so only a click
	// that finds the menu open and leaves it open closes it.
	useEventListener(
		currentDocument,
		'click',
		() => {
			wasOpen = open.value;
		},
		{ capture: true },
	);

	useEventListener(currentDocument, 'click', (event: MouseEvent) => {
		if (wasOpen && open.value && menu.value !== null && wasClickOutside(menu.value, event)) {
			close();
		}
	});

	watch(
		open,
		(isOpen) => {
			if (isOpen) {
				opener = document.activeElement;
				menu.value?.focus();
			} else if (
				opener instanceof HTMLElement &&
				menu.value?.contains(document.activeElement) === true
			) {
				opener.focus();
			}
		},
		{ flush: 'post' },
	);
</script>
