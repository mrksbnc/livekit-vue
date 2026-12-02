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
	LeaveIcon,
	LockLockedIcon,
	MicDisabledIcon,
	MicIcon,
	ParticipantPlaceholder,
	QualityExcellentIcon,
	QualityGoodIcon,
	QualityPoorIcon,
	QualityUnknownIcon,
	ScreenShareIcon,
	ScreenShareStopIcon,
	SpeakerDisabledIcon,
	SpeakerIcon,
	SpinnerIcon,
	UnfocusToggleIcon,
} from '@mrksbnc/livekit-vue';

const ICONS: Record<string, Component> = {
	CameraDisabledIcon,
	CameraIcon,
	ChatCloseIcon,
	ChatIcon,
	ChevronIcon,
	FocusToggleIcon,
	GearIcon,
	LeaveIcon,
	LockLockedIcon,
	MicDisabledIcon,
	MicIcon,
	ParticipantPlaceholder,
	QualityExcellentIcon,
	QualityGoodIcon,
	QualityPoorIcon,
	QualityUnknownIcon,
	ScreenShareIcon,
	ScreenShareStopIcon,
	SpeakerDisabledIcon,
	SpeakerIcon,
	SpinnerIcon,
	UnfocusToggleIcon,
};

const meta = {
	title: 'Icons/Gallery',
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Gallery: Story = {
	render: () => ({
		setup() {
			return () =>
				h(
					'ul',
					{ class: 'sb-icon-grid' },
					Object.entries(ICONS).map(([name, icon]) =>
						h('li', { key: name, class: 'sb-icon-cell' }, [
							h(icon, { 'aria-hidden': 'true' }),
							h('code', name),
						]),
					),
				);
		},
	}),
};
