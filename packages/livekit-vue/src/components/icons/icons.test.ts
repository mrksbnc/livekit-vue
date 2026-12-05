import { mount } from '@vue/test-utils';
import { ConnectionQuality, Track } from 'livekit-client';
import { describe, expect, it } from 'vitest';
import type { Component } from 'vue';

import * as icons from '#/components/icons/index.ts';
import {
	CameraDisabledIcon,
	CameraIcon,
	getConnectionQualityIcon,
	getSourceIcon,
	MicDisabledIcon,
	MicIcon,
	QualityExcellentIcon,
	QualityGoodIcon,
	QualityPoorIcon,
	QualityUnknownIcon,
	ScreenShareIcon,
	ScreenShareStopIcon,
} from '#/components/icons/index.ts';

const iconComponents = Object.entries(icons)
	.filter(([name, icon]) => name.endsWith('Icon') && typeof icon === 'object')
	.map(([name, icon]): [string, Component] => [name, icon as Component]);

describe('icons', () => {
	it.each(iconComponents)('renders %s as a hidden SVG icon', (_name, icon) => {
		const svg = mount(icon).get('svg');

		expect(svg.classes()).toContain('lk-icon');
		expect(svg.attributes('aria-hidden')).toBe('true');
	});

	it('renders the participant placeholder as an SVG', () => {
		expect(mount(icons.ParticipantPlaceholder).find('svg').exists()).toBe(true);
	});
});

describe('getSourceIcon', () => {
	it.each([
		[Track.Source.Microphone, true, MicIcon],
		[Track.Source.Microphone, false, MicDisabledIcon],
		[Track.Source.Camera, true, CameraIcon],
		[Track.Source.Camera, false, CameraDisabledIcon],
		[Track.Source.ScreenShare, true, ScreenShareStopIcon],
		[Track.Source.ScreenShare, false, ScreenShareIcon],
	])('returns the icon of %s when enabled is %s', (source, enabled, icon) => {
		expect(getSourceIcon(source, enabled)).toBe(icon);
	});

	it('returns no icon for a source without one', () => {
		expect(getSourceIcon(Track.Source.Unknown, true)).toBeUndefined();
	});
});

describe('getConnectionQualityIcon', () => {
	it.each([
		[ConnectionQuality.Excellent, QualityExcellentIcon],
		[ConnectionQuality.Good, QualityGoodIcon],
		[ConnectionQuality.Poor, QualityPoorIcon],
		[ConnectionQuality.Lost, QualityUnknownIcon],
		[ConnectionQuality.Unknown, QualityUnknownIcon],
	])('returns the icon of the %s quality', (quality, icon) => {
		expect(getConnectionQualityIcon(quality)).toBe(icon);
	});
});
