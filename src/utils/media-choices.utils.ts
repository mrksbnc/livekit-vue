import {
	loadUserChoices,
	log,
	saveUserChoices,
	type LocalUserChoices,
} from '@livekit/components-core';
import { Track, type TrackPublication } from 'livekit-client';

export interface RememberedMediaState {
	readonly audioEnabled: boolean;
	readonly videoEnabled: boolean;
}

type MediaChoice = Pick<LocalUserChoices, 'audioEnabled' | 'videoEnabled'>;

const CHOICE_KEYS: Partial<Record<Track.Source, keyof MediaChoice>> = {
	[Track.Source.Camera]: 'videoEnabled',
	[Track.Source.Microphone]: 'audioEnabled',
};

const ALL_ENABLED: RememberedMediaState = { audioEnabled: true, videoEnabled: true };

export function loadRememberedMediaState(): RememberedMediaState {
	try {
		const choices = loadUserChoices(ALL_ENABLED);

		return { audioEnabled: choices.audioEnabled, videoEnabled: choices.videoEnabled };
	} catch (error) {
		log.error('Error loading user choices:', error);

		return ALL_ENABLED;
	}
}

export function rememberMediaState(publication: TrackPublication): void {
	const key = CHOICE_KEYS[publication.source];

	if (key === undefined) {
		return;
	}

	try {
		saveUserChoices({ ...loadUserChoices(), [key]: !publication.isMuted });
	} catch (error) {
		log.error('Error saving user choices:', error);
	}
}
