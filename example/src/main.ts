import '@mrksbnc/livekit-vue/styles.css';
import './styles/app.css';
import './styles/call-controls.css';
import { createApp } from 'vue';

import App from './App.vue';
import { router } from './router.ts';

createApp(App).use(router).mount('#app');
