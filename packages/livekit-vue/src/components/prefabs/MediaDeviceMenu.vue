<template>
	<button
		ref="button"
		type="button"
		v-bind="$attrs"
		:class="styleAttrs.class"
		:data-lk-size="styleAttrs['data-lk-size']"
		:aria-pressed="open"
		:aria-expanded="open"
		:disabled="disabled"
		@click="open = !open"
	>
		<slot :open="open" />
	</button>
	<div
		v-if="!disabled"
		ref="menu"
		v-bind="menuAttrs"
		:data-lk-open="open"
		:style="{ visibility: open ? 'visible' : 'hidden' }"
	>
		<slot
			name="prepend"
			:kind="kind"
			:close="close"
		/>
		<MediaDeviceSelect
			v-if="kind !== undefined"
			:kind="kind"
			:initial-selection="initialSelection"
			:track="tracks?.[kind]"
			:request-permissions="needPermissions"
			:unstyled="unstyled"
			@update:active-device-id="handleActiveDeviceChange(kind, $event)"
		/>
		<template v-else>
			<div class="lk-device-menu-heading">{{ t('device.audioInputs') }}</div>
			<MediaDeviceSelect
				kind="audioinput"
				:track="tracks?.audioinput"
				:request-permissions="needPermissions"
				:unstyled="unstyled"
				@update:active-device-id="handleActiveDeviceChange('audioinput', $event)"
			/>
			<div class="lk-device-menu-heading">{{ t('device.videoInputs') }}</div>
			<MediaDeviceSelect
				kind="videoinput"
				:track="tracks?.videoinput"
				:request-permissions="needPermissions"
				:unstyled="unstyled"
				@update:active-device-id="handleActiveDeviceChange('videoinput', $event)"
			/>
		</template>
		<slot
			name="append"
			:kind="kind"
			:close="close"
		/>
	</div>
</template>

<script setup lang="ts">
	import type { LocalAudioTrack, LocalVideoTrack } from 'livekit-client';
	import { ref, useTemplateRef, watch } from 'vue';

	import MediaDeviceSelect from '#/components/controls/MediaDeviceSelect.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useMessages } from '#/context/messages.context.ts';
	import { useMenu } from '#/internal/index.ts';

	export interface MediaDeviceMenuProps extends LkStyleProps {
		kind?: MediaDeviceKind;
		initialSelection?: string;
		tracks?: Partial<Record<MediaDeviceKind, LocalAudioTrack | LocalVideoTrack | undefined>>;
		requestPermissions?: boolean;
		disabled?: boolean;
	}

	const props = withDefaults(defineProps<MediaDeviceMenuProps>(), {
		kind: undefined,
		initialSelection: undefined,
		tracks: undefined,
		requestPermissions: false,
		disabled: false,
	});

	export interface MediaDeviceMenuSlotProps {
		kind: MediaDeviceKind | undefined;
		close: () => void;
	}

	const emits = defineEmits<{ activeDeviceChange: [kind: MediaDeviceKind, deviceId: string] }>();

	const open = defineModel<boolean>('open', { default: false });

	defineSlots<{
		default?: (props: { open: boolean }) => unknown;
		prepend?: (props: MediaDeviceMenuSlotProps) => unknown;
		append?: (props: MediaDeviceMenuSlotProps) => unknown;
	}>();

	defineOptions({ inheritAttrs: false });

	const button = useTemplateRef<HTMLButtonElement>('button');
	const menu = useTemplateRef<HTMLDivElement>('menu');
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-button-menu']);
	const menuAttrs = useStyleAttrs(props, () => ['lk-device-menu']);
	const { t } = useMessages();

	const needPermissions = ref<boolean>(props.requestPermissions);

	function close(): void {
		open.value = false;
	}

	function handleActiveDeviceChange(kind: MediaDeviceKind, deviceId: string | undefined): void {
		if (deviceId === undefined) {
			return;
		}

		open.value = false;
		emits('activeDeviceChange', kind, deviceId);
	}

	useMenu({ button, menu, open });

	watch(
		open,
		(isOpen) => {
			if (isOpen) {
				needPermissions.value = true;
			}
		},
		{ immediate: true },
	);
</script>
