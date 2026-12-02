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

/**
 * Returns the icon for a track source in the given state, or `undefined` for a source without
 * one. The screen share icon shows the action the button takes: share while off, stop while on.
 */
export function getSourceIcon(source: Track.Source, enabled: boolean): Component | undefined {
  switch (source) {
    case Track.Source.Microphone:
      return enabled ? MicIcon : MicDisabledIcon;
    case Track.Source.Camera:
      return enabled ? CameraIcon : CameraDisabledIcon;
    case Track.Source.ScreenShare:
      return enabled ? ScreenShareStopIcon : ScreenShareIcon;
    default:
      return undefined;
  }
}

/** Returns the icon for a connection quality. */
export function getConnectionQualityIcon(quality: ConnectionQuality): Component {
  switch (quality) {
    case ConnectionQuality.Excellent:
      return QualityExcellentIcon;
    case ConnectionQuality.Good:
      return QualityGoodIcon;
    case ConnectionQuality.Poor:
      return QualityPoorIcon;
    default:
      return QualityUnknownIcon;
  }
}
