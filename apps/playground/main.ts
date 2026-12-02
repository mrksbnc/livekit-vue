import '@mrksbnc/livekit-vue/styles.css';
import { createApp } from 'vue';

import { startAnalytics } from './analytics';
import App from './App.vue';
import './site.css';
import './guide.css';

startAnalytics();
createApp(App).mount('#app');
