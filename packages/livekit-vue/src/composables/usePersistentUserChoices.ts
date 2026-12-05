import {
	defaultUserChoices,
	loadUserChoices,
	log,
	saveUserChoices,
	type LocalUserChoices,
} from '@livekit/components-core';
import { ref, watch, type Ref } from 'vue';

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

	/**
	 * The choices as they are stored now. Another writer, such as the room that remembers the muted
	 * microphone, may have saved since this composable loaded them.
	 */
	function getCurrentChoices(): LocalUserChoices {
		if (props.preventLoad === true || props.preventSave === true) {
			return userChoices.value;
		}

		try {
			return loadUserChoices(userChoices.value);
		} catch (error) {
			log.error('Error loading user choices:', error);

			return userChoices.value;
		}
	}

	function update(change: Partial<LocalUserChoices>): void {
		userChoices.value = { ...getCurrentChoices(), ...change };
	}

	function saveAudioInputDeviceId(deviceId: string): void {
		update({ audioDeviceId: deviceId });
	}

	function saveVideoInputDeviceId(deviceId: string): void {
		update({ videoDeviceId: deviceId });
	}

	function saveAudioInputEnabled(enabled: boolean): void {
		update({ audioEnabled: enabled });
	}

	function saveVideoInputEnabled(enabled: boolean): void {
		update({ videoEnabled: enabled });
	}

	function saveUsername(username: string): void {
		update({ username });
	}

	// Saved at once, so that the next change starts from what is stored.
	watch(
		[userChoices, () => props.preventSave ?? false] as const,
		([choices, preventSave]) => {
			try {
				saveUserChoices(choices, preventSave);
			} catch (error) {
				log.error('Error saving user choices:', error);
			}
		},
		{ immediate: true, flush: 'sync' },
	);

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
