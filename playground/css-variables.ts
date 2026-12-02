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
			name: '--lk-bg',
			value: '#111',
			light: '#fff',
			color: true,
			description: 'Background of the room, the prejoin screen, toasts and the settings dialog.',
		},
		{
			name: '--lk-bg-2',
			value: '#1e1e1e',
			light: '#f3f4f6',
			color: true,
			description:
				'Participant tiles, the chat panel, device menus, form fields and the control bar dock.',
		},
		{
			name: '--lk-bg-3',
			value: '#2b2b2b',
			light: '#e5e7eb',
			color: true,
			description: 'The chat message field.',
		},
		{
			name: '--lk-bg-4',
			value: '#373737',
			light: '#d1d5db',
			color: true,
			description:
				'Chat bubbles of other participants and the hover state of the chat close button.',
		},
		{
			name: '--lk-bg-5',
			value: '#444',
			light: '#9ca3af',
			color: true,
			description: 'The default of --lk-control-active-hover-bg.',
		},
		{
			name: '--lk-fg',
			value: '#fff',
			light: '#111',
			color: true,
			description: 'Text and icons, and the highlighted bars of the audio visualizer.',
		},
		{
			name: '--lk-fg-muted',
			value: 'rgb(255 255 255 / 0.7)',
			light: 'rgb(17 17 17 / 0.7)',
			color: true,
			description: 'Secondary text, such as chat timestamps.',
		},
		{
			name: '--lk-border-color',
			value: 'rgb(255 255 255 / 0.1)',
			light: 'rgb(0 0 0 / 0.1)',
			color: true,
			description: 'Borders of the chat, menus, toasts, form fields and the control bar dock.',
		},
		{
			name: '--lk-overlay-bg',
			value: 'rgb(0 0 0 / 0.5)',
			light: 'rgb(255 255 255 / 0.6)',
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
			name: '--lk-accent-bg',
			value: '#1f8cf9',
			color: true,
			description:
				'Primary buttons, active chat, settings and screen share toggles, your own chat bubbles and the unread badge.',
		},
		{
			name: '--lk-accent-fg',
			value: '#fff',
			color: true,
			description: 'Text and icons on the accent color.',
		},
		{
			name: '--lk-accent-hover-bg',
			value: '#3d9bfa',
			color: true,
			description: 'Hover state of accent buttons.',
		},
		{
			name: '--lk-danger-bg',
			value: '#f91f31',
			color: true,
			description:
				'The leave button, the muted indicator and the muted microphone and camera controls.',
		},
		{
			name: '--lk-danger-fg',
			value: '#fff',
			color: true,
			description: 'Text and icons on the danger color.',
		},
		{
			name: '--lk-danger-hover-bg',
			value: '#fa3d4c',
			color: true,
			description: 'Hover state of the leave button.',
		},
		{
			name: '--lk-success',
			value: '#1ff968',
			color: true,
			description: 'Defined for your own components. The components do not read it.',
		},
		{
			name: '--lk-warning',
			value: '#f9b11f',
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
			name: '--lk-control-bg',
			value: 'var(--lk-bg-2)',
			color: true,
			description: 'Background of buttons, pagination controls and background effect options.',
		},
		{
			name: '--lk-control-fg',
			value: 'var(--lk-fg)',
			color: true,
			description: 'Text and icons of buttons and the control bar.',
		},
		{
			name: '--lk-control-hover-bg',
			value: 'var(--lk-bg-3)',
			color: true,
			description: 'Hover state of buttons.',
		},
		{
			name: '--lk-control-active-bg',
			value: 'var(--lk-bg-4)',
			color: true,
			description: 'Pressed and enabled buttons, and the selected device in a device list.',
		},
		{
			name: '--lk-control-active-hover-bg',
			value: 'var(--lk-bg-5)',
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
			name: '--lk-connection-excellent',
			value: '#06db4d',
			color: true,
			description: 'Connection quality indicator at excellent quality.',
		},
		{
			name: '--lk-connection-good',
			value: '#f9b11f',
			color: true,
			description: 'Connection quality indicator at good quality.',
		},
		{
			name: '--lk-connection-poor',
			value: '#f91f31',
			color: true,
			description: 'Connection quality indicator at poor quality.',
		},
		{
			name: '--lk-speaking-color',
			value: '#1f8cf9',
			color: true,
			description: 'The ring around the tile of a participant who is speaking.',
		},
		{
			name: '--lk-focus-ring',
			value: '#1f8cf9',
			color: true,
			description: 'Keyboard focus outline of buttons and form fields.',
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
			name: '--lk-font-family',
			value:
				"system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji'",
			description: 'Font of every component.',
		},
		{
			name: '--lk-line-height',
			value: '1.5',
			description: 'Line height of every component.',
		},
		{
			name: '--lk-shadow',
			value: '0 0.5rem 1.5rem rgb(0 0 0 / 0.15)',
			light: '0 0.5rem 1.5rem rgb(0 0 0 / 0.08)',
			description:
				'Shadow of the chat, menus, toasts, the settings dialog and the control bar dock.',
		},
		{
			name: '--lk-transition',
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
			name: '--lk-font-size',
			value: '1rem',
			sizes: { sm: '0.875rem', md: '1rem', lg: '1.125rem' },
			description: 'Body text and button labels.',
		},
		{
			name: '--lk-font-size-sm',
			value: '0.875rem',
			sizes: { sm: '0.75rem', md: '0.875rem', lg: '1rem' },
			description: 'Participant names, tile metadata and the pagination count.',
		},
		{
			name: '--lk-control-height',
			value: '2.5rem',
			sizes: { sm: '2rem', md: '2.5rem', lg: '3rem' },
			description: 'Minimum height of buttons and form fields.',
		},
		{
			name: '--lk-control-padding-x',
			value: '0.75rem',
			sizes: { sm: '0.5rem', md: '0.75rem', lg: '1rem' },
			description: 'Horizontal padding of buttons and form fields.',
		},
		{
			name: '--lk-icon-size',
			value: '1rem',
			sizes: { sm: '0.875rem', md: '1rem', lg: '1.25rem' },
			description: 'Width and height of icons. The control bar sets it to 1.25rem.',
		},
		{
			name: '--lk-gap',
			value: '0.5rem',
			sizes: { sm: '0.375rem', md: '0.5rem', lg: '0.75rem' },
			description: 'Space between items, and the default of --lk-grid-gap.',
		},
		{
			name: '--lk-padding',
			value: '0.75rem',
			sizes: { sm: '0.5rem', md: '0.75rem', lg: '1rem' },
			description: 'Padding of the chat, toasts and the agent control bar.',
		},
		{
			name: '--lk-radius',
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
			name: '--lk-control-bar-height',
			value: '69px',
			description:
				'Height kept free for the control bar below the conference layout and the chat panel.',
		},
		{
			name: '--lk-control-bar-radius',
			value: '0.75rem',
			description:
				'Corner radius of the control bar buttons. The dock adds its padding to it. Set 2rem for round buttons.',
		},
		{
			name: '--lk-grid-gap',
			value: 'var(--lk-gap)',
			description: 'Space between and around the tiles of the grid and focus layouts.',
		},
		{
			name: '--lk-tile-radius',
			value: '1rem',
			description: 'Corner radius of participant tiles, their video and their placeholder.',
		},
		{
			name: '--lk-avatar-size',
			value: 'clamp(2.5rem, 40cqmin, 8rem)',
			description:
				'Width and height of the avatar on a tile without video. The default takes 40% of the shorter side of the tile.',
		},
		{
			name: '--lk-avatar-bg',
			value: 'hsl(var(--lk-avatar-hue, 210) 45% 40%)',
			color: true,
			description: 'Background of the initials. The default gives each participant its own color.',
		},
		{
			name: '--lk-speaking-indicator-width',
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
			name: '--lk-bar-gap',
			value: '1.5rem',
			description: 'Space between the bars.',
		},
		{
			name: '--lk-bar-width',
			value: '0.75rem',
			description: 'Width of each bar.',
		},
		{
			name: '--lk-bar-radius',
			value: '2rem',
			description: 'Corner radius of each bar.',
		},
		{
			name: '--lk-bar-bg',
			value: 'rgb(136 136 136 / 20%)',
			color: true,
			description: 'Color of a bar at rest.',
		},
		{
			name: '--lk-bar-highlight-bg',
			value: 'var(--lk-fg)',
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
			name: '--lk-col-count',
			value: '1',
			description: 'Column count of the grid layout, from the grid that fits the container.',
		},
		{
			name: '--lk-row-count',
			value: '1',
			description: 'Row count of the grid layout.',
		},
		{
			name: '--lk-avatar-hue',
			value: 'set by ParticipantAvatar',
			description:
				'A hue from 0 to 359, derived from the identity of the participant, so that a participant keeps one color.',
		},
		{
			name: '--lk-max-visible-tiles',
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
