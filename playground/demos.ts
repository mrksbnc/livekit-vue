import { defineAsyncComponent } from 'vue';

import { DEMO_ID, type Demo } from './types';

export const DEFAULT_DEMO: Demo = {
	id: DEMO_ID.videoConference,
	title: 'Video conference',
	description: 'The VideoConference prefab: grid, focus, chat, settings and control bar.',
	component: defineAsyncComponent(() => import('./demos/VideoConferenceDemo.vue')),
};

export const DEMOS: readonly Demo[] = [
	DEFAULT_DEMO,
	{
		id: DEMO_ID.audioConference,
		title: 'Audio conference',
		description: 'The AudioConference prefab: audio tiles and an audio-only control bar.',
		component: defineAsyncComponent(() => import('./demos/AudioConferenceDemo.vue')),
	},
	{
		id: DEMO_ID.preJoin,
		title: 'Pre-join',
		description: 'PreJoin picks the devices first, then the room joins with those choices.',
		component: defineAsyncComponent(() => import('./demos/PreJoinDemo.vue')),
	},
	{
		id: DEMO_ID.customLayout,
		title: 'Custom layout',
		description: 'A room built from the parts: tracks, grid, custom tiles and toggles.',
		component: defineAsyncComponent(() => import('./demos/CustomLayoutDemo.vue')),
	},
	{
		id: DEMO_ID.voiceAssistant,
		title: 'Voice assistant',
		description: 'useVoiceAssistant with a bar visualizer, transcript and Krisp noise filter.',
		component: defineAsyncComponent(() => import('./demos/VoiceAssistantDemo.vue')),
	},
	{
		id: DEMO_ID.agentSession,
		title: 'Agent session',
		description: 'useSession, useAgent and useSessionMessages around a chat with an agent.',
		component: defineAsyncComponent(() => import('./demos/AgentSessionDemo.vue')),
	},
];

export function findDemo(id: unknown): Demo {
	return DEMOS.find((demo) => demo.id === id) ?? DEFAULT_DEMO;
}
