import { defineAsyncComponent } from 'vue';

import { DEMO_ID, type Demo } from './types.ts';

export const DEFAULT_DEMO: Demo = {
	id: DEMO_ID.videoConference,
	title: 'Video conference',
	description:
		'The VideoConference prefab, with the grid and focus layouts, the chat, raised hands, the control bar, background effects in the camera menu, and video quality settings.',
	component: defineAsyncComponent(() => import('./demos/VideoConferenceDemo.vue')),
	canEncrypt: true,
};

export const DEMOS: readonly Demo[] = [
	DEFAULT_DEMO,
	{
		id: DEMO_ID.audioConference,
		title: 'Audio conference',
		description:
			'The AudioConference prefab, with a tile for each participant, raised hands, an audio-only control bar and the chat.',
		component: defineAsyncComponent(() => import('./demos/AudioConferenceDemo.vue')),
		canEncrypt: true,
	},
	{
		id: DEMO_ID.preJoin,
		title: 'Pre-join',
		description:
			'PreJoin lets the participant choose a name, devices and the video quality. The room then joins with those choices.',
		component: defineAsyncComponent(() => import('./demos/PreJoinDemo.vue')),
		canEncrypt: true,
	},
	{
		id: DEMO_ID.customLayout,
		title: 'Custom layout',
		description:
			'A room built from individual components: a track grid with custom tiles and track toggles.',
		component: defineAsyncComponent(() => import('./demos/CustomLayoutDemo.vue')),
		canEncrypt: true,
	},
	{
		id: DEMO_ID.voiceAssistant,
		title: 'Voice assistant',
		description:
			'useVoiceAssistant with a bar visualizer, a live transcript, and the Krisp noise filter.',
		component: defineAsyncComponent(() => import('./demos/VoiceAssistantDemo.vue')),
		canEncrypt: false,
	},
	{
		id: DEMO_ID.agentSession,
		title: 'Agent session',
		description:
			'useSession, useAgent, and useSessionMessages, used together for a chat with an agent.',
		component: defineAsyncComponent(() => import('./demos/AgentSessionDemo.vue')),
		canEncrypt: false,
	},
];

export function findDemo(id: unknown): Demo {
	return DEMOS.find((demo) => demo.id === id) ?? DEFAULT_DEMO;
}
