import {
	defaultUserChoices,
	loadUserChoices,
	log,
	saveUserChoices,
	type LocalUserChoices,
} from '@livekit/components-core';
import { ref, watchEffect, type Ref } from 'vue';

export interface UsePersistentUserChoicesProps {
	readonly defaults?: Partial<LocalUserChoices>;
	readonly preventSave?: boolean;
	readonly preventLoad?: boolean;
}

export interface UsePersistentUserChoices {
	readonly userChoices: Ref<LocalUserChoices>;
	readonly saveAudioInputEnabled: (enabled: boolean) => void;
	readonly saveVideoInputEnabled: (enabled: boolean) => void;
	readonly saveAudioInputDeviceId: (deviceId: string) => void;
	readonly saveVideoInputDeviceId: (deviceId: string) => void;
	readonly saveUsername: (username: string) => void;
}

function getInitialChoices(props: UsePersistentUserChoicesProps): LocalUserChoices {
	try {
		return loadUserChoices(props.defaults, props.preventLoad ?? false);
	} catch (error) {
		log.error('Error loading user choices:', error);

		return { ...defaultUserChoices, ...props.defaults };
	}
}

export function usePersistentUserChoices(
	props: UsePersistentUserChoicesProps = {},
): UsePersistentUserChoices {
	const userChoices = ref<LocalUserChoices>(getInitialChoices(props));

	function saveAudioInputDeviceId(deviceId: string): void {
		userChoices.value = { ...userChoices.value, audioDeviceId: deviceId };
	}

	function saveVideoInputDeviceId(deviceId: string): void {
		userChoices.value = { ...userChoices.value, videoDeviceId: deviceId };
	}

	function saveAudioInputEnabled(enabled: boolean): void {
		userChoices.value = { ...userChoices.value, audioEnabled: enabled };
	}

	function saveVideoInputEnabled(enabled: boolean): void {
		userChoices.value = { ...userChoices.value, videoEnabled: enabled };
	}

	function saveUsername(username: string): void {
		userChoices.value = { ...userChoices.value, username };
	}

	watchEffect(() => {
		try {
			saveUserChoices(userChoices.value, props.preventSave ?? false);
		} catch (error) {
			log.error('Error saving user choices:', error);
		}
	});

	const result: UsePersistentUserChoices = {
		userChoices,
		saveAudioInputEnabled,
		saveVideoInputEnabled,
		saveAudioInputDeviceId,
		saveVideoInputDeviceId,
		saveUsername,
	};

	return result;
}
