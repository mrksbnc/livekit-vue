export interface SizeValues {
	readonly sm: string;
	readonly md: string;
	readonly lg: string;
}

export interface CssVariable {
	readonly name: string;
	readonly value: string;
	readonly light?: string;
	readonly sizes?: SizeValues;
	readonly color?: boolean;
	readonly description: string;
}

export interface CssVariableGroup {
	readonly id: string;
	readonly title: string;
	readonly description: string;
	readonly kind: CssVariableGroupKind;
	readonly variables: readonly CssVariable[];
}

export const CSS_VARIABLE_GROUP_KIND = {
	theme: 'theme',
	size: 'size',
	fallback: 'fallback',
	runtime: 'runtime',
} as const;

export type CssVariableGroupKind =
	(typeof CSS_VARIABLE_GROUP_KIND)[keyof typeof CSS_VARIABLE_GROUP_KIND];

const SURFACES: CssVariableGroup = {
	id: 'surfaces-and-text',
	title: 'Surfaces and text',
	description:
		'The background steps from the room background up to the lightest surface. The light theme replaces each of them.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-bg',
			value: '#111',
			light: '#f2f3f6',
			color: true,
			description: 'Background of the room, the prejoin screen, toasts and the settings dialog.',
		},
		{
			name: '--vlk-bg-2',
			value: '#1e1e1e',
			light: '#fff',
			color: true,
			description:
				'Participant tiles, the chat panel, device menus, form fields and the control bar dock.',
		},
		{
			name: '--vlk-bg-3',
			value: '#2b2b2b',
			light: '#e9ebf0',
			color: true,
			description: 'The chat message field.',
		},
		{
			name: '--vlk-bg-4',
			value: '#373737',
			light: '#dcdfe6',
			color: true,
			description:
				'Chat bubbles of other participants and the hover state of the chat close button.',
		},
		{
			name: '--vlk-bg-5',
			value: '#444',
			light: '#c3c8d1',
			color: true,
			description: 'The default of --vlk-control-active-hover-bg.',
		},
		{
			name: '--vlk-fg',
			value: '#fff',
			light: '#15171c',
			color: true,
			description: 'Text and icons, and the highlighted bars of the audio visualizer.',
		},
		{
			name: '--vlk-fg-muted',
			value: 'rgb(255 255 255 / 0.7)',
			light: 'rgb(21 23 28 / 0.62)',
			color: true,
			description: 'Secondary text, such as chat timestamps.',
		},
		{
			name: '--vlk-border-color',
			value: 'rgb(255 255 255 / 0.1)',
			light: 'rgb(21 23 28 / 0.12)',
			color: true,
			description: 'Borders of the chat, menus, toasts, form fields and the control bar dock.',
		},
		{
			name: '--vlk-overlay-bg',
			value: 'rgb(0 0 0 / 0.5)',
			light: 'rgb(242 243 246 / 0.7)',
			color: true,
			description: 'Defined for your own overlays. The components do not read it.',
		},
	],
};

const ACCENT: CssVariableGroup = {
	id: 'accent-and-danger',
	title: 'Accent and danger',
	description: 'Both themes use the same accent and danger colors.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-accent-bg',
			value: '#1f8cf9',
			light: '#0b6bde',
			color: true,
			description:
				'Primary buttons, active chat, settings and screen share toggles, your own chat bubbles and the unread badge.',
		},
		{
			name: '--vlk-accent-fg',
			value: '#fff',
			color: true,
			description: 'Text and icons on the accent color.',
		},
		{
			name: '--vlk-accent-hover-bg',
			value: '#3d9bfa',
			light: '#0a5dc2',
			color: true,
			description: 'Hover state of accent buttons.',
		},
		{
			name: '--vlk-danger-bg',
			value: '#f91f31',
			light: '#dc2334',
			color: true,
			description:
				'The leave button, the muted indicator and the muted microphone and camera controls.',
		},
		{
			name: '--vlk-danger-fg',
			value: '#fff',
			color: true,
			description: 'Text and icons on the danger color.',
		},
		{
			name: '--vlk-danger-hover-bg',
			value: '#fa3d4c',
			light: '#c01d2d',
			color: true,
			description: 'Hover state of the leave button.',
		},
		{
			name: '--vlk-success',
			value: '#1ff968',
			light: '#0f9a4c',
			color: true,
			description: 'Defined for your own components. The components do not read it.',
		},
		{
			name: '--vlk-warning',
			value: '#f9b11f',
			light: '#c27803',
			color: true,
			description: 'Defined for your own components. The components do not read it.',
		},
	],
};

const CONTROLS: CssVariableGroup = {
	id: 'controls',
	title: 'Controls',
	description:
		'Buttons read these instead of the surface colors. They default to the surface steps of the current theme.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-control-bg',
			value: 'var(--vlk-bg-2)',
			color: true,
			description: 'Background of buttons, pagination controls and background effect options.',
		},
		{
			name: '--vlk-control-fg',
			value: 'var(--vlk-fg)',
			color: true,
			description: 'Text and icons of buttons and the control bar.',
		},
		{
			name: '--vlk-control-hover-bg',
			value: 'var(--vlk-bg-3)',
			color: true,
			description: 'Hover state of buttons.',
		},
		{
			name: '--vlk-control-active-bg',
			value: 'var(--vlk-bg-4)',
			color: true,
			description: 'Pressed and enabled buttons, and the selected device in a device list.',
		},
		{
			name: '--vlk-control-active-hover-bg',
			value: 'var(--vlk-bg-5)',
			color: true,
			description: 'Hover state of pressed buttons.',
		},
	],
};

const STATUS: CssVariableGroup = {
	id: 'status',
	title: 'Status',
	description: 'Colors that show the state of a participant or of the keyboard focus.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-connection-excellent',
			value: '#06db4d',
			light: '#0f9a4c',
			color: true,
			description: 'Connection quality indicator at excellent quality.',
		},
		{
			name: '--vlk-connection-good',
			value: '#f9b11f',
			light: '#c27803',
			color: true,
			description: 'Connection quality indicator at good quality.',
		},
		{
			name: '--vlk-connection-poor',
			value: '#f91f31',
			light: '#dc2334',
			color: true,
			description: 'Connection quality indicator at poor quality.',
		},
		{
			name: '--vlk-speaking-color',
			value: '#1f8cf9',
			light: '#0b6bde',
			color: true,
			description: 'The ring around the tile of a participant who is speaking.',
		},
		{
			name: '--vlk-focus-ring',
			value: '#1f8cf9',
			light: '#0b6bde',
			color: true,
			description: 'Keyboard focus outline of buttons and form fields.',
		},
		{
			name: '--vlk-tile-badge-bg',
			value: 'rgb(0 0 0 / 0.4)',
			light: 'rgb(255 255 255 / 0.85)',
			color: true,
			description: 'Background of the name badge and the focus button on a tile.',
		},
		{
			name: '--vlk-tile-badge-fg',
			value: '#fff',
			light: '#15171c',
			color: true,
			description: 'Text and icon color of the name badge and the focus button on a tile.',
		},
		{
			name: '--vlk-avatar-tone',
			value: '45% 40%',
			light: '72% 88%',
			description:
				'Saturation and lightness of the initials background. Each participant adds its own hue.',
		},
		{
			name: '--vlk-avatar-ink-tone',
			value: '0% 100%',
			light: '50% 30%',
			description: 'Saturation and lightness of the initials, with the same hue as the background.',
		},
	],
};

const TYPE_AND_MOTION: CssVariableGroup = {
	id: 'type-and-motion',
	title: 'Type, shadow and motion',
	description:
		'The root element of each component sets the font. Popovers and the dock share the shadow.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-font-family',
			value:
				"system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji'",
			description: 'Font of every component.',
		},
		{
			name: '--vlk-line-height',
			value: '1.5',
			description: 'Line height of every component.',
		},
		{
			name: '--vlk-shadow',
			value: '0 0.5rem 1.5rem rgb(0 0 0 / 0.15)',
			light: '0 1px 2px rgb(16 24 40 / 0.06), 0 0.5rem 1.5rem rgb(16 24 40 / 0.08)',
			description:
				'Shadow of the chat, menus, toasts, the settings dialog and the control bar dock.',
		},
		{
			name: '--vlk-transition',
			value: '150ms ease',
			description: 'Duration and easing of color changes on hover and press.',
		},
	],
};

const SIZES: CssVariableGroup = {
	id: 'size',
	title: 'Size',
	description:
		'The size prop or data-lk-size sets these to the sm, md or lg scale. md is the default.',
	kind: CSS_VARIABLE_GROUP_KIND.size,
	variables: [
		{
			name: '--vlk-font-size',
			value: '1rem',
			sizes: { sm: '0.875rem', md: '1rem', lg: '1.125rem' },
			description: 'Body text and button labels.',
		},
		{
			name: '--vlk-font-size-sm',
			value: '0.875rem',
			sizes: { sm: '0.75rem', md: '0.875rem', lg: '1rem' },
			description: 'Participant names, tile metadata and the pagination count.',
		},
		{
			name: '--vlk-control-height',
			value: '2.5rem',
			sizes: { sm: '2rem', md: '2.5rem', lg: '3rem' },
			description: 'Minimum height of buttons and form fields.',
		},
		{
			name: '--vlk-control-padding-x',
			value: '0.75rem',
			sizes: { sm: '0.5rem', md: '0.75rem', lg: '1rem' },
			description: 'Horizontal padding of buttons and form fields.',
		},
		{
			name: '--vlk-icon-size',
			value: '1rem',
			sizes: { sm: '0.875rem', md: '1rem', lg: '1.25rem' },
			description: 'Width and height of icons. The control bar sets it to 1.25rem.',
		},
		{
			name: '--vlk-gap',
			value: '0.5rem',
			sizes: { sm: '0.375rem', md: '0.5rem', lg: '0.75rem' },
			description: 'Space between items, and the default of --vlk-grid-gap.',
		},
		{
			name: '--vlk-padding',
			value: '0.75rem',
			sizes: { sm: '0.5rem', md: '0.75rem', lg: '1rem' },
			description: 'Padding of the chat, toasts and the agent control bar.',
		},
		{
			name: '--vlk-radius',
			value: '0.5rem',
			sizes: { sm: '0.375rem', md: '0.5rem', lg: '0.625rem' },
			description: 'Corner radius of buttons, form fields, menus, toasts and dialogs.',
		},
	],
};

const LAYOUT: CssVariableGroup = {
	id: 'layout-and-tiles',
	title: 'Layout and tiles',
	description:
		'The stylesheet does not define these. Each rule reads them with a fallback, so set them only to change the default.',
	kind: CSS_VARIABLE_GROUP_KIND.fallback,
	variables: [
		{
			name: '--vlk-control-bar-height',
			value: '69px',
			description:
				'Height kept free for the control bar below the conference layout and the chat panel.',
		},
		{
			name: '--vlk-control-bar-radius',
			value: 'var(--vlk-radius)',
			description: 'Corner radius of the control bar buttons. The dock adds its padding to it.',
		},
		{
			name: '--vlk-grid-gap',
			value: 'var(--vlk-gap)',
			description: 'Space between and around the tiles of the grid and focus layouts.',
		},
		{
			name: '--vlk-tile-radius',
			value: '1rem',
			description: 'Corner radius of participant tiles, their video and their placeholder.',
		},
		{
			name: '--vlk-avatar-size',
			value: 'clamp(2.5rem, 40cqmin, 8rem)',
			description:
				'Width and height of the avatar on a tile without video. The default takes 40% of the shorter side of the tile.',
		},
		{
			name: '--vlk-avatar-bg',
			value: 'hsl(var(--vlk-avatar-hue, 210) var(--vlk-avatar-tone))',
			description: 'Background of the initials. The default gives each participant its own color.',
		},
		{
			name: '--vlk-avatar-fg',
			value: 'hsl(var(--vlk-avatar-hue, 210) var(--vlk-avatar-ink-tone))',
			description:
				'Color of the initials. The default is a dark shade of the background in the light theme.',
		},
		{
			name: '--vlk-speaking-indicator-width',
			value: '2.5px',
			description:
				'Width of the speaking ring. Unlike the others, .lk-participant-tile sets this one.',
		},
	],
};

const AUDIO_BARS: CssVariableGroup = {
	id: 'audio-bars',
	title: 'Audio bars',
	description:
		'The bar visualizer of audio tiles and voice assistants reads these with a fallback. Audio tiles set the gap and width to 0.5rem; the agent control bar sets them to 2px and 4px.',
	kind: CSS_VARIABLE_GROUP_KIND.fallback,
	variables: [
		{
			name: '--vlk-bar-gap',
			value: '1.5rem',
			description: 'Space between the bars.',
		},
		{
			name: '--vlk-bar-width',
			value: '0.75rem',
			description: 'Width of each bar.',
		},
		{
			name: '--vlk-bar-radius',
			value: '2rem',
			description: 'Corner radius of each bar.',
		},
		{
			name: '--vlk-bar-bg',
			value: 'rgb(136 136 136 / 20%)',
			color: true,
			description: 'Color of a bar at rest.',
		},
		{
			name: '--vlk-bar-highlight-bg',
			value: 'var(--vlk-fg)',
			color: true,
			description: 'Color of a highlighted bar, and of every bar while the agent speaks.',
		},
	],
};

const RUNTIME: CssVariableGroup = {
	id: 'set-by-components',
	title: 'Set by components',
	description:
		'The components write these inline as the layout changes. Read them in your own styles, but do not set them.',
	kind: CSS_VARIABLE_GROUP_KIND.runtime,
	variables: [
		{
			name: '--vlk-col-count',
			value: '1',
			description: 'Column count of the grid layout, from the grid that fits the container.',
		},
		{
			name: '--vlk-row-count',
			value: '1',
			description: 'Row count of the grid layout.',
		},
		{
			name: '--vlk-avatar-hue',
			value: 'set by ParticipantAvatar',
			description:
				'A hue from 0 to 359, derived from the identity of the participant, so that a participant keeps one color.',
		},
		{
			name: '--vlk-max-visible-tiles',
			value: 'set by CarouselLayout',
			description: 'Number of tiles the carousel fits along its axis. Each tile takes that share.',
		},
	],
};

export const CSS_VARIABLE_GROUPS: readonly CssVariableGroup[] = [
	SURFACES,
	ACCENT,
	CONTROLS,
	STATUS,
	TYPE_AND_MOTION,
	SIZES,
	LAYOUT,
	AUDIO_BARS,
	RUNTIME,
];
