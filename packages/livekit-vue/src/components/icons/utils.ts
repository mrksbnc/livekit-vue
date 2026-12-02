import { ConnectionQuality, Track } from 'livekit-client';
import type { Component } from 'vue';

import CameraDisabledIcon from './CameraDisabledIcon.vue';
import CameraIcon from './CameraIcon.vue';
import MicDisabledIcon from './MicDisabledIcon.vue';
import MicIcon from './MicIcon.vue';
import QualityExcellentIcon from './QualityExcellentIcon.vue';
import QualityGoodIcon from './QualityGoodIcon.vue';
import QualityPoorIcon from './QualityPoorIcon.vue';
import QualityUnknownIcon from './QualityUnknownIcon.vue';
import ScreenShareIcon from './ScreenShareIcon.vue';
import ScreenShareStopIcon from './ScreenShareStopIcon.vue';

interface SourceIcons {
	readonly enabled: Component;
	readonly disabled: Component;
}

const SOURCE_ICONS: Partial<Record<Track.Source, SourceIcons>> = {
	[Track.Source.Microphone]: { enabled: MicIcon, disabled: MicDisabledIcon },
	[Track.Source.Camera]: { enabled: CameraIcon, disabled: CameraDisabledIcon },
	[Track.Source.ScreenShare]: { enabled: ScreenShareStopIcon, disabled: ScreenShareIcon },
};

const CONNECTION_QUALITY_ICONS: Partial<Record<ConnectionQuality, Component>> = {
	[ConnectionQuality.Excellent]: QualityExcellentIcon,
	[ConnectionQuality.Good]: QualityGoodIcon,
	[ConnectionQuality.Poor]: QualityPoorIcon,
};

export function getSourceIcon(source: Track.Source, enabled: boolean): Component | undefined {
	const icons = SOURCE_ICONS[source];

	if (icons === undefined) {
		return undefined;
	}

	return enabled ? icons.enabled : icons.disabled;
}

export function getConnectionQualityIcon(quality: ConnectionQuality): Component {
	return CONNECTION_QUALITY_ICONS[quality] ?? QualityUnknownIcon;
}
