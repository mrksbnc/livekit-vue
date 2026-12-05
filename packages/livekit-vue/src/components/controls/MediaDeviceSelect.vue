<template>
	<ul v-bind="styleAttrs">
		<li
			v-for="(device, index) in devices"
			:id="device.deviceId === '' ? undefined : device.deviceId"
			:key="device.deviceId"
			:data-lk-active="isActive(device.deviceId, index)"
		>
			<slot
				:device="device"
				:active="isActive(device.deviceId, index)"
				:select="() => select(device.deviceId)"
			>
				<button
					type="button"
					class="lk-button"
					:aria-current="isActive(device.deviceId, index) ? 'true' : undefined"
					@click="select(device.deviceId)"
				>
					{{ deviceLabel(device, index) }}
				</button>
			</slot>
		</li>
	</ul>
</template>

<script setup lang="ts">
	import { RoomEvent, type LocalAudioTrack, type LocalVideoTrack } from 'livekit-client';
	import { computed, onMounted, watch } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useMediaDeviceSelect } from '#/composables/useMediaDeviceSelect.ts';
	import { useMessages } from '#/context/messages.context.ts';
	import { useMaybeRoomContext } from '#/context/room.context.ts';
	import type { LkMessageKey } from '#/i18n/messages.ts';

	export interface MediaDeviceSelectProps extends LkStyleProps {
		kind: MediaDeviceKind;
		initialSelection?: string;
		exactMatch?: boolean;
		track?: LocalAudioTrack | LocalVideoTrack;
		requestPermissions?: boolean;
	}

	const props = withDefaults(defineProps<MediaDeviceSelectProps>(), {
		initialSelection: undefined,
		exactMatch: true,
		track: undefined,
		requestPermissions: undefined,
	});

	const emits = defineEmits<{
		deviceListChange: [devices: MediaDeviceInfo[]];
		deviceSelectError: [error: Error];
		error: [error: Error];
	}>();

	const activeDeviceModel = defineModel<string | undefined>('activeDeviceId');

	defineSlots<{
		default?: (props: { device: MediaDeviceInfo; active: boolean; select: () => void }) => unknown;
	}>();

	// A browser gives a device a label only after the page has the permission to use it.
	const KIND_LABELS = {
		audioinput: 'device.microphone',
		videoinput: 'device.camera',
		audiooutput: 'device.speaker',
	} as const satisfies Record<MediaDeviceKind, LkMessageKey>;

	const room = useMaybeRoomContext();
	const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({
		kind: props.kind,
		room: room?.value,
		get track() {
			return props.track;
		},
		get requestPermissions() {
			return props.requestPermissions;
		},
		onError: handleError,
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-list', 'lk-media-device-select']);
	const { t } = useMessages();

	const hasDefault = computed<boolean>(() => {
		return devices.value.some((info) => info.label.toLowerCase().startsWith('default'));
	});

	function handleError(error: Error): void {
		room?.value?.emit(RoomEvent.MediaDevicesError, error);
		emits('error', error);
	}

	function select(deviceId: string, exact: boolean = props.exactMatch): void {
		setActiveMediaDevice(deviceId, { exact }).catch((error: unknown) => {
			emits('deviceSelectError', error instanceof Error ? error : new Error(String(error)));
		});
	}

	function deviceLabel(device: MediaDeviceInfo, index: number): string {
		return device.label === ''
			? t('device.unnamed', { kind: t(KIND_LABELS[props.kind]), index: index + 1 })
			: device.label;
	}

	function isActive(deviceId: string, index: number): boolean {
		return (
			deviceId === activeDeviceId.value ||
			(!hasDefault.value && index === 0 && activeDeviceId.value === 'default')
		);
	}

	watch(devices, (list) => emits('deviceListChange', list));

	watch(activeDeviceId, (deviceId) => {
		activeDeviceModel.value = deviceId;
	});

	watch(activeDeviceModel, (deviceId) => {
		if (deviceId !== undefined && deviceId !== activeDeviceId.value) {
			select(deviceId);
		}
	});

	onMounted(() => {
		const initial = props.initialSelection ?? activeDeviceModel.value;

		// The initial selection is often `default`, which Chrome has for microphones only. An exact
		// match on it would fail and stop a camera track, so the initial selection is a preference.
		if (initial !== undefined) {
			select(initial, false);
		}
	});
</script>
