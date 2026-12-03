import type { Component } from 'vue';

import type { RoomEncryptionOptions } from '@mrksbnc/livekit-vue';

export const DEMO_ID = {
	videoConference: 'video-conference',
	audioConference: 'audio-conference',
	preJoin: 'pre-join',
	customLayout: 'custom-layout',
	voiceAssistant: 'voice-assistant',
	agentSession: 'agent-session',
} as const;

export type DemoId = (typeof DEMO_ID)[keyof typeof DEMO_ID];

export interface Demo {
	readonly id: DemoId;
	readonly title: string;
	readonly description: string;
	readonly component: Component;
	readonly canEncrypt: boolean;
}

export interface DemoProps {
	serverUrl: string;
	token: string;
	encryption?: RoomEncryptionOptions;
}

export interface DemoEmits {
	leave: [];
	error: [error: Error];
}
