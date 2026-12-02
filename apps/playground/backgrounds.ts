import type { BackgroundImage } from '@mrksbnc/livekit-vue/background';

import dawn from './assets/backgrounds/dawn.jpg';
import lagoon from './assets/backgrounds/lagoon.jpg';
import studio from './assets/backgrounds/studio.jpg';

export const BACKGROUND_IMAGES: readonly BackgroundImage[] = [
	{ url: dawn, label: 'Dawn' },
	{ url: lagoon, label: 'Lagoon' },
	{ url: studio, label: 'Studio' },
];
