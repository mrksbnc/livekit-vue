import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h, type Component } from 'vue';

import {
	CameraDisabledIcon,
	CameraIcon,
	ChatCloseIcon,
	ChatIcon,
	ChevronIcon,
	FocusToggleIcon,
	GearIcon,
	HandIcon,
	LeaveIcon,
	LockLockedIcon,
	MicDisabledIcon,
	MicIcon,
	ParticipantPlaceholder,
	PinIcon,
	QualityExcellentIcon,
	QualityGoodIcon,
	QualityPoorIcon,
	QualityUnknownIcon,
	RaisedHandIcon,
	ScreenShareIcon,
	ScreenShareStopIcon,
	SpeakerDisabledIcon,
	SpeakerIcon,
	SpinnerIcon,
	UnfocusToggleIcon,
	UnpinIcon,
} from '@mrksbnc/livekit-vue';

const ICONS: Record<string, Component> = {
	CameraDisabledIcon,
	CameraIcon,
	ChatCloseIcon,
	ChatIcon,
	ChevronIcon,
	FocusToggleIcon,
	GearIcon,
	HandIcon,
	LeaveIcon,
	LockLockedIcon,
	MicDisabledIcon,
	MicIcon,
	ParticipantPlaceholder,
	PinIcon,
	QualityExcellentIcon,
	QualityGoodIcon,
	QualityPoorIcon,
	QualityUnknownIcon,
	RaisedHandIcon,
	ScreenShareIcon,
	ScreenShareStopIcon,
	SpeakerDisabledIcon,
	SpeakerIcon,
	SpinnerIcon,
	UnfocusToggleIcon,
	UnpinIcon,
};

interface IconArgs {
	size: number;
	color?: string;
}

const meta = {
	title: 'Icons/Gallery',
	argTypes: {
		size: {
			description: 'The width and the height of each icon, in pixels.',
			control: { type: 'range', min: 12, max: 48, step: 2 },
			table: { type: { summary: 'number' }, defaultValue: { summary: '16' } },
		},
		color: {
			description: 'The text color, which each icon inherits.',
			control: 'color',
			table: { type: { summary: 'string' } },
		},
	},
	args: { size: 24 },
} satisfies Meta<IconArgs>;

export default meta;

type Story = StoryObj<IconArgs>;

/** Every icon of the library, by its name. */
export const Gallery: Story = {
	render: ({ size, color }) => ({
		setup() {
			return () =>
				h(
					'ul',
					{ class: 'sb-icon-grid', style: { color } },
					Object.entries(ICONS).map(([name, icon]) =>
						h('li', { key: name, class: 'sb-icon-cell' }, [
							h(icon, {
								'aria-hidden': 'true',
								style: { width: `${size}px`, height: `${size}px` },
							}),
							h('code', name),
						]),
					),
				);
		},
	}),
};
