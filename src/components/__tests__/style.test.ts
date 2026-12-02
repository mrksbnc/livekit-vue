import { getConnectionQualityIcon, getSourceIcon } from '@/components/icons';
import CameraDisabledIcon from '@/components/icons/CameraDisabledIcon.vue';
import MicIcon from '@/components/icons/MicIcon.vue';
import QualityUnknownIcon from '@/components/icons/QualityUnknownIcon.vue';
import ScreenShareIcon from '@/components/icons/ScreenShareIcon.vue';
import { useStyleAttrs } from '@/components/style';
import { mount } from '@vue/test-utils';
import { ConnectionQuality, Track } from 'livekit-client';
import { describe, expect, it } from 'vitest';
import { reactive } from 'vue';

describe('useStyleAttrs', () => {
  it('returns the classes and the size', () => {
    const attrs = useStyleAttrs({ size: 'sm' }, () => ['lk-button', false, 'lk-button--icon']);
    expect(attrs.value).toEqual({ class: ['lk-button', 'lk-button--icon'], 'data-lk-size': 'sm' });
  });

  it('drops the classes when unstyled, and follows reactive props', () => {
    const props = reactive<{ unstyled?: boolean }>({ unstyled: false });
    const attrs = useStyleAttrs(props, () => ['lk-button']);
    expect(attrs.value.class).toEqual(['lk-button']);
    props.unstyled = true;
    expect(attrs.value.class).toEqual([]);
  });
});

describe('icons', () => {
  it('picks the icon for a source and state', () => {
    expect(getSourceIcon(Track.Source.Microphone, true)).toBe(MicIcon);
    expect(getSourceIcon(Track.Source.Camera, false)).toBe(CameraDisabledIcon);
    expect(getSourceIcon(Track.Source.ScreenShare, false)).toBe(ScreenShareIcon);
    expect(getSourceIcon(Track.Source.Unknown, true)).toBeUndefined();
  });

  it('falls back to the unknown quality icon', () => {
    expect(getConnectionQualityIcon(ConnectionQuality.Unknown)).toBe(QualityUnknownIcon);
  });

  it('renders a hidden svg with the icon class', () => {
    const svg = mount(MicIcon).get('svg');
    expect(svg.classes()).toContain('lk-icon');
    expect(svg.attributes('aria-hidden')).toBe('true');
  });
});
