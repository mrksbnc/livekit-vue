import { createRouter, createWebHistory } from 'vue-router';

import CallPage from './pages/CallPage.vue';
import TeamChatPage from './pages/TeamChatPage.vue';

export const router = createRouter({
	history: createWebHistory(),
	routes: [
		{ path: '/', redirect: '/video' },
		{
			path: '/video/:room?',
			name: 'video',
			component: CallPage,
			props: (route) => ({ kind: 'video', room: route.params.room }),
		},
		{
			path: '/audio/:room?',
			name: 'audio',
			component: CallPage,
			props: (route) => ({ kind: 'audio', room: route.params.room }),
		},
		{
			path: '/team-chat/:room?',
			name: 'team-chat',
			component: TeamChatPage,
			props: (route) => ({ room: route.params.room }),
		},
	],
});
