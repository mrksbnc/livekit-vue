interface ImportMetaEnv {
	readonly VITE_LIVEKIT_URL?: string;
	readonly VITE_LIVEKIT_TOKEN?: string;
	readonly VITE_LIVEKIT_TOKEN_PATH?: string;
	readonly VITE_LIVEKIT_PARTICIPANTS_PATH?: string;
	readonly VITE_STORYBOOK_URL?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
